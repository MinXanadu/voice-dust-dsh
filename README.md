![Voice Dust · 声尘](media/cover.png)

**English**　/　[简体中文](README.zh-CN.md)　 · 　[**Download for Mac ↗**](https://github.com/MinXanadu/voice-dust-dsh/releases/latest/download/Voice-Dust-macOS-arm64.zip)　 · 　[MIT](LICENSE)

# Voice Dust for DeepSeek Harness

Speak Mandarin into the chat composer. Particles rise from the waveform and settle into characters as you speak. Stop to put the transcript in your draft, then edit it before sending.

**声尘** · 普通话实时听写，停止后写入草稿。 [中文安装指南 →](README.zh-CN.md)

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
