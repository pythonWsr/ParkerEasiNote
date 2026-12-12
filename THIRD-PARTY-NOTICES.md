# 第三方组件与许可

本项目本体以 MIT 许可发布（见 [LICENSE](LICENSE)）。以下组件随程序一同分发，**保留其原有许可**，使用与再分发时请一并遵守。

| 组件 | 版本 | 许可 | 用途 | 位置 |
| --- | --- | --- | --- | --- |
| [JSZip](https://stuk.github.io/jszip/) | 3.10.1 | MIT 或 GPLv3（双许可，本项目按 MIT 使用） | 解析 `.pptx` / `.docx`、导出课件包 | `www/vendor/jszip.min.js` |
| [pdf.js](https://mozilla.github.io/pdf.js/) | 3.11.174 | Apache-2.0 | 打开与渲染 PDF | `www/vendor/pdf.min.js`、`pdf.worker.min.js` |
| [three.js](https://threejs.org/) | r13x（2010–2021） | MIT | 立体图形、3D 星球 | `www/vendor/three.min.js` |
| [MathJax](https://www.mathjax.org/) | 3.2.x（tex-svg） | Apache-2.0 | 公式排版 | `www/vendor/mathjax-tex-svg.js` |
| [@vladmandic/face-api](https://github.com/vladmandic/face-api) | 1.7.12 | MIT | 摄像头人脸/手势相关能力 | `www/vendor/faceapi/` |
| [Font Awesome Free](https://fontawesome.com/) | 6.5.0 | 图标 CC BY 4.0 / 字体 SIL OFL 1.1 / 代码 MIT | 全站图标 | `www/vendor/fa/` |
| [Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) | — | SIL OFL 1.1 | 手写体标题 | `www/assets/fonts/PatrickHand.ttf` |
| [Electron](https://www.electronjs.org/) | 33.0.0 | MIT | 桌面运行时 | 构建依赖 |
| [electron-builder](https://www.electron.build/) | 25.1.8 | MIT | 打包 | 构建依赖 |
| [resedit](https://github.com/jet2jet/resedit-js) | 2.x | MIT | 写 exe 图标与版本资源 | 构建依赖 |

## 关于 Font Awesome Free 的署名要求

图标部分采用 **CC BY 4.0**，再分发时需保留署名。本项目已在「关于」页与本文档中标注，如果你 fork 后删掉了关于页，请在文档中另行保留：

> Font Awesome Free by Fonticons, Inc. — https://fontawesome.com

## 关于学科数据

`www/data/hanzi.js`（汉字笔顺）、`www/data/poems*.js`（诗词）为教学用途整理的静态数据，来源分散，未逐条追溯原始授权。**如需商用或再分发，请自行核实数据合规性**；本项目不对这部分数据的授权状态作任何承诺。

## 关于团队头像

`www/assets/avatars/` 下为团队成员本人提供的头像。fork 或二次分发时请替换为自己的素材，避免侵犯肖像权。
