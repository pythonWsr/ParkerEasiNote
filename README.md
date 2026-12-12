# 快捷白板 · ParkerEasiNote10

<p align="center">
  <img src="src/assets/img/logo.png" width="96" alt="ParkerEasiNote10">
</p>

<p align="center"><b>让板书成为画面里唯一的主角</b></p>

<p align="center">
  <img alt="version" src="https://img.shields.io/badge/version-10.8.1-2DC360">
  <img alt="license" src="https://img.shields.io/badge/license-MIT-2C6BE0">
  <img alt="electron" src="https://img.shields.io/badge/Electron-33-47848F">
  <img alt="offline" src="https://img.shields.io/badge/offline-ready-FF9500">
</p>

写给教室的白板软件。内核是一套**纯 HTML / CSS / JavaScript** 的网页白板——没有构建步骤、没有后端、没有 CDN 依赖；外层是 **Electron 桌面外壳**，负责全屏覆盖任务栏、启动图、**桌面批注**（在 PPT / Word / 任何软件上直接圈画）与自动更新。

> 面向的是「一台讲台电脑 + 一块触屏 / 数位板」的真实课堂，而不是通用绘图软件。

![启动页](assets/splash.png)

---

## 目录

- [一、特性](#一特性)
- [二、架构](#二架构)
- [三、目录结构](#三目录结构)
- [四、本地运行](#四本地运行)
- [五、打包发布](#五打包发布)
- [六、数据与存档](#六数据与存档)
- [七、自动更新](#七自动更新)
- [八、二次开发](#八二次开发)
- [九、已知限制](#九已知限制)
- [十、许可与致谢](#十许可与致谢)

---

## 一、特性

**书写**

- 笔迹带压感（优先读 `pointerEvent.pressure`，无压感设备按速度补间），支持笔 / 荧光笔 / 橡皮
- 双层渲染：内容层（图片、PDF、图形）与笔迹层分离，**橡皮只擦笔迹，擦不掉图片和 PDF**
- 手掌可当橡皮（按接触面积判定），抬手自动回到笔；光标是 11px 小圆点，落笔即隐藏
- 套索选择、框选、全选本页；选中笔迹可改色、可拖动、可缩放

**课堂**

- 多页板书、页面缩略图、存档（IndexedDB）与一键清空
- 桌面批注：把整个桌面当草稿纸，悬浮 dock 可拖到任意位置，`Ctrl+Alt+A` 呼出、`Ctrl+Alt+W` 回白板
- 计时器、板中板、相机取景（展台）、屏幕录制式视频插入
- 导入 PPT / Word / PDF 直接开讲（PPT 与 PDF 可圈画，Word 自动分页）；PPT 内音频视频可点开

**学科工具**

- 汉字（笔顺）、拼音、音标、化学式、函数图像、立体图形、元素周期表、单位换算
- 诗词（含高中篇目）、Mindmap、可录音导出的钢琴（88 键）、小键盘

**其它**

- AI 总结与问 AI（DeepSeek / 智谱 / Moonshot / OpenAI，Key 自带，走浏览器直连）
- 完全离线：所有依赖都在 `src/vendor/`，断网不影响任何功能
- 快捷键可自定义（P 笔 / E 橡皮 / S 选择 / `[` `]` 调粗细 …）

## 二、架构

```
┌──────────────────────────────────────────────────────────┐
│  主进程 main.js                                          │
│  · app:// 自定义协议（替代 file://，Worker/字体/摄像头   │
│    都按安全上下文处理）                                  │
│  · IPC：annotate / update / shell / app                  │
│  · 单实例锁、全局快捷键、电源锁                          │
└───────┬───────────────────────┬──────────────────────────┘
        │                       │
┌───────▼─────────┐   ┌─────────▼──────────────┐
│ 启动图 splash   │   │ 主窗口 mainWin         │
│ 2 秒后切换      │   │ 无边框 + 全屏 + 置顶   │
└─────────────────┘   │ 加载 src/index.html    │
                      └─────────┬──────────────┘
                                │ 点「桌面批注」
                      ┌─────────▼──────────────┐
                      │ 批注层 overlayWin      │
                      │ transparent + 置顶     │
                      │ setIgnoreMouseEvents   │
                      │ 穿透 / 可交互切换      │
                      └────────────────────────┘
```

**为什么用 `app://` 而不是 `file://`**：`file://` 下 PDF.js 的 Worker、Web font、`getUserMedia` 都会被判成不安全上下文或跨域，`app://` 注册为 `standard + secure + supportFetchAPI` 后这些问题一次性消失。

**笔迹为什么分两层**：单 canvas 上做 `destination-out` 擦除，会把同一块像素里的图片一起擦掉。所以内容层（图片/PDF/图形）单独缓存成一张离屏 canvas，橡皮只在笔迹层做合成，重绘时先贴内容缓存再叠笔迹层。

**坐标为什么用 `offsetX`**：`clientX - rect.left` 在有缩放（`transform: scale`）或高 DPR 的触屏上会偏移，`offsetX` 由浏览器按元素坐标系算好，实测 500,400 落笔即 500,400。

## 三、目录结构

```
.
├── main.js                 主进程：窗口、协议、IPC、自动更新
├── preload.js              主窗口桥（window.easinote）
├── preload-overlay.js      批注层桥
├── splash.html             启动图（2 秒）
├── overlay.html/css/js     桌面批注层 + 悬浮 dock
├── assets/                 应用图标、启动图、托盘图
├── installer/
│   ├── portable.nsi        便携版单文件 exe（NSIS）
│   └── setup.nsi           安装版（可选路径 / 检测旧版先卸载）
├── tools/
│   ├── build-win.sh        一键出 Windows 包（Linux 上也能跑）
│   └── patch-icon.js       用纯 JS 写 exe 图标与版本资源（不需要 wine）
└── src/                    ←—— 白板内核，可单独当网页用
    ├── index.html
    ├── css/                tokens / app / components / tools
    ├── js/
    │   ├── config.js       品牌、版本、团队、AI 接口
    │   ├── app.js          状态、元素模型、笔迹、工具分发
    │   └── features/       每块功能一个文件（存档、计时器、学科…）
    ├── data/               汉字、诗词数据
    ├── vendor/             JSZip / pdf.js / three.js / MathJax / face-api / FontAwesome
    ├── assets/             字体、头像、钢琴采样、logo
    ├── README.md           产品手册（功能、使用、原理）
    └── LICENSE
```

## 四、本地运行

**环境**：Node.js ≥ 18、npm。Windows / macOS / Linux 均可。

```bash
npm install          # 只有 electron 与 electron-builder，几分钟
npm start            # 起桌面版（含启动图、全屏、桌面批注）
```

只想看网页版内核，不需要 Electron：

```bash
cd www && python3 -m http.server 8080
# 打开 http://localhost:8080
```

> 直接双击 `src/index.html` 也能用，但 `file://` 下 PDF.js worker 受限制，建议起个本地静态服务。

## 五、打包发布

### 方式一：electron-builder（Windows / macOS 原生环境）

```bash
npm run pack:dir     # 只解包，产出 dist/win-unpacked
npx electron-builder --win nsis --x64
```

### 方式二：Linux 上交叉构建（本项目实际使用的方式）

Linux 上没有 wine 也能出 Windows 包，靠的是「electron-builder 解包 → resedit 写图标 → makensis 编译 NSIS」三步：

```bash
npm install
npm run build:win    # 见 tools/build-win.sh
```

产物：

| 文件 | 说明 |
| --- | --- |
| `out/快捷白板.exe` | 便携版，单文件，双击即用 |
| `dist/快捷白板-10.8.1-安装版.exe` | 安装版，可选安装路径、检测到旧版先卸载（不删板书存档） |

首次运行 `build:win` 需要 `makensis`。electron-builder 会把 NSIS 下到 `~/.cache/electron-builder/nsis/`，脚本里已按该路径引用；换机器时确认一下版本号目录名。

**关于图标与版本号**：`assets/icon.ico` 与 `tools/patch-icon.js`（里面 `setFileVersion(10, 8, 1, 0)`）两处都要改，否则 exe 属性里还是旧版本。

## 六、数据与存档

| 内容 | 位置 |
| --- | --- |
| 板书存档 | `%APPDATA%/ParkerEasiNote10`（macOS：`~/Library/Application Support/ParkerEasiNote10`） |
| 偏好设置 | 同目录下的 `Local Storage` / `IndexedDB` |
| 导出的图片、课件 | 用户选择的位置；`桌面版` 会记住上次目录 |

`main.js` 开头把 `app.getPath('userData')` 固定到 `ParkerEasiNote10`，所以**换版本、重装都不会清空存档**；卸载安装版时也只删程序目录。

## 七、自动更新

主进程轮询一个静态 JSON，不需要服务端逻辑：

```json
{
  "version": "10.8.2",
  "notes": "## 本次更新\n- 修了 PDF 缩放后笔迹偏移",
  "url": "https://example.com/ParkerEasiNote10-10.8.2-安装版.exe",
  "sha256": "……",
  "size": 104857600,
  "force": false
}
```

- 地址在 `main.js` 顶部的 `UPDATE_MANIFEST_URL`，也可用环境变量 `EN10_UPDATE_URL` 覆盖
- **检查失败一律静默**，不弹任何窗，不打扰上课
- 有新版才弹窗，展示渲染后的 `notes`，按钮为「忽略 / 更新」
- 下载后校验 SHA256 再执行安装包

## 八、二次开发

**换品牌**：只改 `src/js/config.js`（名称、版本、官网、GitHub、交流群、团队名单）。

**加一个工具**：`src/js/features/` 下新建文件 → `index.html` 末尾加 `<script>` → 在 `src/js/features/toolbar.js` 或 `tiles.js` 里注册入口。工具栏按钮统一走 `[data-tool]` 约定，样式走 `css/tools.css`。

**改学科内容**：`src/js/features/subjects-*.js` 每个学科一个文件，数据结构是 `{ name, icon, panel() }`，加学科不用动核心。

**注意 `config.js` 的 `aiKeyPrefix`**：留空时每位用户填自己的完整 Key；填成 `sk-xxx` 才会出现「只输后 6 位」的简化登录。**不要把真实密钥提交到公开仓库。**

代码没有构建步骤，改完刷新即可，不需要 webpack / vite。

## 九、已知限制

诚实地列在这里，避免重复踩坑：

- **Flash 内容**：Chromium 88 起已移除 Flash 插件，只能走 Ruffle 模拟，AS3 复杂交互跑不全
- **希沃 `.enbx`**：格式未公开，需要真实样本才能解析，当前不支持
- **PPT 兼容性**：`.pptx` 走自研解析（`ppt-ext.js`），复杂动画、SmartArt、部分图表会退化成静态图
- 桌面批注在**部分全屏独占游戏 / 受保护视频**上盖不住（系统级 DRM 层）
- 高 DPI 多屏、屏幕缩放比例不同的混合环境，批注层坐标偶尔需要重新校准
- 便携版无法自我覆盖更新，需要手动替换文件；自动更新只对安装版有效

## 十、许可与致谢

本项目以 **MIT License** 开源，见 [LICENSE](LICENSE)。

内置第三方库的许可与来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)：JSZip（MIT/GPLv3 双许可）、three.js（MIT）、pdf.js（Apache-2.0）、MathJax（Apache-2.0）、face-api（MIT）、Font Awesome Free（CC BY 4.0 / OFL 1.1 / MIT）、Patrick Hand 字体（OFL 1.1）。

感谢 [@ParkerStudio](https://github.com/ParkerStudio) 与所有参与测试的一线老师。

> 题库、诗词、汉字笔顺等数据仅供课堂教学使用；商用或再分发前请自行确认数据来源合规。
