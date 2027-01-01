<p align="center"><a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest"><img src="media/cover.png" width="100%" alt="声尘"></a></p>

<h3 align="center">复制这段话，发给你的编程助手</h3>

```text
请按以下仓库帮我安装声尘，检查 Mac、语音输入插件和 Apple 普通话语音模型。
使用本机实时听写，让我自己确认麦克风权限。
https://github.com/MinXanadu/voice-dust-dsh
```

<p align="center"><sub>Apple 芯片 · macOS 26+ · 实时识别仅支持普通话</sub></p>

<p align="center">
  <a href="https://github.com/MinXanadu/voice-dust-dsh/stargazers"><img src="https://img.shields.io/github/stars/MinXanadu/voice-dust-dsh" alt="GitHub stars"></a>
  <a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest"><img src="https://img.shields.io/github/v/release/MinXanadu/voice-dust-dsh" alt="Release"></a>
  <img src="https://img.shields.io/badge/macOS-26%2B-blue" alt="macOS 26+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT"></a>
</p>

<p align="center">简体中文 | <a href="README.md">English</a> &nbsp; · &nbsp; <strong><a href="https://github.com/MinXanadu/voice-dust-dsh/releases/latest/download/Voice-Dust-macOS-arm64.zip">下载插件</a></strong> &nbsp; · &nbsp; <a href="#开始听写">安装说明</a></p>

<p align="center">如果这个项目对你有帮助，欢迎点亮右上角的 ★ Star。</p>

## 声尘是什么？

声尘让你在 DeepSeek Harness 的输入框里直接说普通话。边说边看字幕，按停止把文字放进草稿，检查后再发送。

说到一半想重来？按 **Esc** 丢弃这次录音。想保留原来的听写服务，也可以只用声尘的粒子波形。

## 两种听写方式

### 实时听写 · 从声波到文字

![字符、圆点、方块三种雾蓝与沙色粒子飞向实时字幕](media/live.gif)

字符随音量堆叠，圆点在波峰闪烁，方块离开波峰后旋转、缩小。录音时点击波形，就能在三种形态间切换。

### 原生听写 · 粒子如何组成波形

![雾蓝与沙色粒子在上方逐段拼出录音波形](media/native.gif)

*动图使用插件的粒子绘制代码，配以模拟音量和示例字幕。在插件设置的「粒子颜色」中选择「雾蓝与沙色」，即可使用图中的配色。*

## 开始听写

适用于 **Apple 芯片 Mac · macOS 26 及以上** 的本机 DSH 桌面端。需要 DSH `^0.4.1-alpha.1`、语音输入、麦克风权限及已下载的 Apple 普通话（`zh_CN`）语音模型。界面支持中英文，本地实时识别仅支持普通话。

1. [下载发行版 ZIP](https://github.com/MinXanadu/voice-dust-dsh/releases/latest/download/Voice-Dust-macOS-arm64.zip) 并解压，把文件夹放在准备长期保留的位置。
2. 启用 **语音输入**。打开 **插件 → 添加插件**，选择解压后包含 `package.json` 的 `Voice-Dust` 本地目录，启用声尘。
3. 点击麦克风，说一句话。**停止** 写入草稿，按 **Esc** 取消。本地听写满五分钟自动停止。

## 选择听写方式

| 模式 | 音频去向 |
| :--- | :--- |
| **本地实时听写** · 默认 | 页面将音频流传给 DSH 主机。在本机运行时，由这台 Mac 的 Apple Speech 识别。语音助手不保存音频和转写文件。 |
| **原生听写** | 停止后由 DSH 配置的服务转写，可能使用云端。 |

如需音频留在本机，请使用本机主机。草稿及已发送消息仍由 DSH 处理。模型不可用时，可在 **插件 → 声尘** 切换模式。禁用插件即可恢复原生控件。

### 字符　·　圆点　·　方块

录音时点击波形即可切换形状。插件设置提供五款配色，也可以跟随主题。浏览器会分别记住形状、颜色和听写模式。

## 从源码构建

使用 Node.js 24 和带 macOS 26 或更新 SDK 的 Swift，无需安装 npm 依赖。如果 macOS 拦截临时签名的助手，请审阅源码并在本机构建，不要关闭系统安全保护。

```sh
git clone https://github.com/MinXanadu/voice-dust-dsh.git
cd voice-dust-dsh
npm run build
npm test
```

按上方步骤选择仓库目录安装。不要同时启用两个 `@local/voice-dust` 副本。

## 贡献者与许可

DSH 集成与维护 · [@MinXanadu](https://github.com/MinXanadu) · [MIT](LICENSE)

粒子渲染器改编自 [Voice Dust](https://github.com/linziyan0410-crypto/voice-dust) (`dd5b70a`, [MIT](vendor/LICENSE)) · Roboto Mono [SIL OFL 1.1](vendor/skills/voice-dust/assets/Roboto-Mono-OFL.txt).
