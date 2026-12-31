// Voice Dust Live: stream 16 kHz mono signed 16-bit little-endian PCM on stdin.
// stdout is JSON Lines: ready, cumulative partial updates, then one final result on EOF.
// The audio stays on this Mac; this process has no network or microphone code.
import Speech
import AVFoundation
import Foundation
import Darwin
import CoreMedia

struct LiveError: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
}

final class Output: @unchecked Sendable {
    private let lock = NSLock()
    private var lastText = ""
    func send(_ value: [String: Any]) {
        guard let data = try? JSONSerialization.data(withJSONObject: value, options: [.sortedKeys]),
              let text = String(data: data, encoding: .utf8) else { return }
        lock.lock()
        defer { lock.unlock() }
        FileHandle.standardOutput.write(Data((text + "\n").utf8))
    }
    func update(_ text: String) {
        lock.lock()
        defer { lock.unlock() }
        guard text != lastText else { return }
        lastText = text
        let data = try! JSONSerialization.data(withJSONObject: ["text": text, "final": false], options: [.sortedKeys])
        FileHandle.standardOutput.write(data + Data([10]))
    }
    func error(_ message: String) { send(["error": message]) }
}

struct TranscriptSegment: Sendable {
    let start: Double
    let end: Double
    let text: String
}

// SpeechTranscriber reports each result for a time range, not one ever-growing transcript.
// Final results are immutable segments; only the active non-final segment may be revised.
// Keep every finalized segment and replace the volatile tail when the next range arrives.
final class TranscriptAccumulator: @unchecked Sendable {
    private let lock = NSLock()
    private var finalized: [TranscriptSegment] = []
    private var volatileSegment: TranscriptSegment?
    private let epsilon = 0.000001

    private func overlaps(_ a: TranscriptSegment, _ b: TranscriptSegment) -> Bool {
        a.start < b.end - epsilon && b.start < a.end - epsilon
    }

    private func assemble() -> String {
        finalized.map(\.text).joined() + (volatileSegment?.text ?? "")
    }

    func apply(start: Double, end: Double, text: String, isFinal: Bool) -> String {
        lock.lock()
        defer { lock.unlock() }
        let incoming = TranscriptSegment(start: start, end: end, text: text)
        if isFinal {
            // A final result supersedes the current volatile tail. Replace an earlier final
            // for the same/overlapping range so duplicate updates never duplicate its text.
            finalized.removeAll { existing in
                overlaps(existing, incoming) ||
                    (abs(existing.start - incoming.start) < epsilon && abs(existing.end - incoming.end) < epsilon)
            }
            finalized.append(incoming)
            finalized.sort { $0.start < $1.start }
            volatileSegment = nil
        } else {
            volatileSegment = incoming
        }
        return assemble()
    }

    func current() -> String {
        lock.lock()
        defer { lock.unlock() }
        return assemble()
    }
}

let output = Output()
let transcript = TranscriptAccumulator()
let audioFormat = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: 16000, channels: 1, interleaved: false)!
let model = SpeechTranscriber(locale: Locale(identifier: "zh_CN"), preset: .progressiveTranscription)
let analyzer = SpeechAnalyzer(modules: [model])
let (rawAudio, rawSink) = AsyncStream<Data>.makeStream()
let (audioInputs, inputSink) = AsyncStream<AnalyzerInput>.makeStream()

func emitError(_ error: Error) {
    let message = (error as? LiveError)?.description ?? error.localizedDescription
    output.error(message.isEmpty ? "Local speech recognition failed" : message)
}

do {
    let installed = await SpeechTranscriber.installedLocales
    guard installed.contains(where: { $0.identifier == "zh_CN" }) else {
        throw LiveError("Local Chinese speech model is not installed. Download it in system language settings.")
    }

    // Begin accepting stdin before preparation finishes; AsyncStream buffers incoming frames.
    let stdin = FileHandle.standardInput
    stdin.readabilityHandler = { handle in
        let data = handle.availableData
        if data.isEmpty {
            handle.readabilityHandler = nil
            rawSink.finish()
        } else {
            rawSink.yield(data)
        }
    }

    let reader = Task {
        for try await result in model.results {
            let text = String(result.text.characters)
            let visible = transcript.apply(
                start: result.range.start.seconds,
                end: CMTimeRangeGetEnd(result.range).seconds,
                text: text,
                isFinal: result.isFinal
            )
            output.update(visible)
        }
    }

    try await analyzer.prepareToAnalyze(in: audioFormat)
    try await analyzer.start(inputSequence: audioInputs)
    output.send(["ready": true])

    var pending = Data()
    for await chunk in rawAudio {
        pending.append(chunk)
        let usable = pending.count - pending.count % 2
        if usable > 0 {
            let bytes = pending.subdata(in: 0..<usable)
            pending.removeSubrange(0..<usable)
            let frames = usable / 2
            guard let buffer = AVAudioPCMBuffer(pcmFormat: audioFormat, frameCapacity: AVAudioFrameCount(frames)) else {
                throw LiveError("Could not allocate an audio buffer")
            }
            buffer.frameLength = AVAudioFrameCount(frames)
            guard let destination = buffer.int16ChannelData?[0] else {
                throw LiveError("Could not access the audio buffer")
            }
            bytes.withUnsafeBytes { raw in
                if let source = raw.baseAddress { memcpy(destination, source, usable) }
            }
            inputSink.yield(AnalyzerInput(buffer: buffer))
        }
    }
    if !pending.isEmpty {
        throw LiveError("Incomplete audio sample at end of input")
    }

    inputSink.finish()
    try await analyzer.finalizeAndFinishThroughEndOfInput()
    try await reader.value
    stdin.readabilityHandler = nil
    // Emit the single terminal message only after finalization has succeeded. If the
    // recognizer leaves a last volatile segment, it remains part of the assembled transcript.
    output.send(["text": transcript.current(), "final": true])
} catch {
    FileHandle.standardInput.readabilityHandler = nil
    rawSink.finish()
    inputSink.finish()
    emitError(error)
    Darwin.exit(1)
}
