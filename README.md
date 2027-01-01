<p align="center"><a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest"><img src="media/cover.png" width="100%" alt="Voice Dust"></a></p>

<h3 align="center">Copy this prompt and send it to your coding agent</h3>

```text
Help me install Voice Dust from the repository below. Check my Mac, Voice Input and Apple’s Mandarin speech model.
Use local live dictation and leave microphone permission to me.
https://github.com/MinXanadu/voice-dust-dsh
```

<p align="center"><sub>Apple silicon · macOS 26+ · Live recognition supports Mandarin only</sub></p>

<p align="center">
  <a href="https://github.com/MinXanadu/voice-dust-dsh/stargazers"><img src="https://img.shields.io/github/stars/MinXanadu/voice-dust-dsh" alt="GitHub stars"></a>
  <a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest"><img src="https://img.shields.io/github/v/release/MinXanadu/voice-dust-dsh" alt="Release"></a>
  <img src="https://img.shields.io/badge/macOS-26%2B-blue" alt="macOS 26+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center"><a href="README.zh-CN.md">简体中文</a> | English &nbsp; · &nbsp; <strong><a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest/download/Voice-Dust-macOS-arm64.zip">Download</a></strong> &nbsp; · &nbsp; <a href="#start-dictating">Setup</a></p>

<p align="center">If you find Voice Dust useful, give it a ★ on GitHub.</p>

## What Voice Dust is

Voice Dust adds live Mandarin captions to the DeepSeek Harness composer. Speak, watch the words appear, then press Stop to put the transcript in your draft. You decide when to send it.

Press **Esc** to discard a take. If you prefer your existing dictation provider, keep it and use Voice Dust for the animated waveform.

## Two ways to dictate

### Live dictation · From sound to text

![Mist-blue and sand glyphs, dots and tiles rising toward live captions](media/live.gif)

Glyphs stack with your voice. Dots shimmer at the crest. Tiles turn and shrink as they rise. Click the waveform while recording to switch styles.

### Native dictation · Building the waveform

![Mist-blue and sand particles assembling each stroke of the recording history](media/native.gif)

*Rendered with the plugin’s particle code, synthetic levels and sample captions. Choose **Mist & Sand** under **Particle color** in the plugin settings for this look.*

## Start dictating

For the local DSH desktop app on **Apple silicon · macOS 26+**. Requires DSH `^0.4.1-alpha.1`, Voice Input, microphone access and Apple’s installed Mandarin (`zh_CN`) speech model. The interface supports English and Chinese; live recognition is Mandarin only.

1. [Download the release ZIP](https://github.com/MinXanadu/voice-dust-dsh/releases/latest/download/Voice-Dust-macOS-arm64.zip) and unzip it. Keep the folder in a permanent location.
2. Enable **Voice Input**. In **Plugins → Add plugin**, select the local `Voice-Dust` folder containing `package.json`. Enable Voice Dust.
3. Click the microphone and speak. **Stop** inserts text; **Esc** discards the recording. Live sessions stop after five minutes.

## Choose your input

| Mode | What happens to your audio |
| :--- | :--- |
| **Live on device** · default | The page streams PCM to the DSH host. On a local Mac, Apple Speech transcribes it on that Mac. The helper does not save audio or transcripts. |
| **Native dictation** | DSH transcribes on stop using your configured provider, which may be a cloud service. |

Use a local host for on-device privacy. Drafts and sent messages follow DSH settings. In **Plugins → Voice Dust**, change modes if the language model is unavailable. Disable the plugin to restore the original controls.

### Glyph　·　Dot　·　Tile

Click the waveform during recording to cycle shapes. The plugin settings offer five palettes plus theme matching. Your browser remembers shape, color and mode separately.

## Build from source

Use Node.js 24 and Swift with the macOS 26 SDK or later. No npm dependencies are needed. If macOS blocks the ad-hoc signed helper, review the source and build locally rather than disabling system protections.

```sh
git clone https://github.com/MinXanadu/voice-dust-dsh.git
cd voice-dust-dsh
npm run build
npm test
```

Install the repository directory as above. Do not enable two copies of `@local/voice-dust` together.

## Contributors & licenses

DSH integration and maintenance · [@MinXanadu](https://github.com/MinXanadu) · [MIT](LICENSE)

Particle renderer adapted from [Voice Dust](https://github.com/linziyan0410-crypto/voice-dust) (`dd5b70a`, [MIT](vendor/LICENSE)) · Roboto Mono [SIL OFL 1.1](vendor/skills/voice-dust/assets/Roboto-Mono-OFL.txt).
