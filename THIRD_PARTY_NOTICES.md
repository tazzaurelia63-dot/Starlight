# 依赖、素材来源和发布边界

**Starlight 6.1.3 · Carbon × Silicon**

清单记录本次发布实际包含的文件和已找到的授权资料。本项目的原创代码许可已选择 Apache-2.0。第三方素材不因项目许可而被重新授权。附带的第三方许可只适用于其对应部分。

| 组成 | 上游、来源与用途 | 已随包保留的材料 |
| --- | --- | --- |
| 前端、粒子、极光、记忆、后端 | 6.1 项目基础上增量修改。原生 JavaScript、WebGL、Canvas 2D、Web Audio，无 Three.js 或其他运行时框架 | 原创代码现采用 Apache-2.0，见 LICENSE 和 NOTICE；仓库署名 Carbon × Silicon |
| 艺术字 | [Great Vibes](https://github.com/googlefonts/great-vibes) 的 WOFF2 字体，沿用原包 | SIL Open Font License 1.1，见 `src/GreatVibes-license.txt`、`dist/GreatVibes-license.txt`。CSS 同时嵌入许可证 |
| 界面字体与图标 | 系统字体回退，项目内 SVG 路径，未下载系统字库 | 见 `src/style.css`、`src/identity.js`、`src/app.js`、`src/icon.svg` |
| 手势运行时 | [MediaPipe](https://github.com/google-ai-edge/mediapipe) JavaScript 和 WASM，Worker 在用户授权后本机执行 | `dist/vision/LICENSE.txt` 包含 Apache-2.0。保留各原文件注释 |
| 手势模型 | [Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)，来自 6.0.1 的 `dist/vision/model.js`，未更新权重 | 模型文件引用同目录许可证。项目持有人于 2026-12-25 确认可以公开再分发；随包资料未独立确认具体权重的上游版本及完整条款。保留原许可声明，并请下游使用者遵守对应条款。解码后 SHA-256 为 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1` |
| 解压组件 | [pako 1.0.11](https://github.com/nodeca/pako)，只使用 inflate | `dist/vision/inflate.js` 内含 MIT 和相关移植代码声明 |
| 冰湖与封面 | `dist/lake.webp`、`dist/cover.jpg` 均为原项目风景资产，6.1.1 没有替换 | 文件散列列于 `checks613/public.sha256`。项目持有人于 2026-12-25 确认可以公开再分发；原工程无单独素材授权书，对这些资产不新增 Apache-2.0 授权 |
| 头像占位及测试图 | 原版程序化风景头像。QA 用几何雪山、湖面与天空图，额外测试图由 `test/dusk.cjs` 生成。未使用人物或真实相册 | 不随 Web 站点分发测试图。旧版格式测试在本机构造可校验的占位载荷 |
| 本地测试工具 | Node.js、[用户态 Canvas 测试库](https://github.com/Brooooooklyn/canvas) 0.1.100、可选 Mesa、PyOpenGL、Pillow | npm 锁文件标记测试库为 MIT。其他为外置开发环境依赖，发布包未打包 |
| 构建与彩蛋 | esbuild 0.25.12 仅在构建时转换脚本。星夜巡游由项目内 Canvas 路径与粒子程序生成 | esbuild 开发工具为 MIT，二进制不随包发布。巡游不使用外部素材或音频 |
| 6.1 历史站托管 | Pagey 静态站与既有加密寄存后端 | 第三方托管条款独立适用。部署包未包含平台注入的脚本及任何私密管理链接 |

## 公网寄存

6.1.3 的新客户端通过浏览器 Web Crypto 实现与 [PrivateBin v2](https://github.com/PrivateBin/PrivateBin/wiki/Encryption-format) 的数据交互，未附带该项目的服务端代码。privatebin.cc 与 paste.plus 是独立的公网服务，使用受各自条款与可用性约束。

## 音乐

沿用 6.0.1 的 `src/carol.js`，只用历史乐谱的主题旋律，Web Audio 在浏览器内按音乐盒音色实现，默认静音。下列版本信息来自工程注释及前版的来源记录。

- F. X. Gruber 的《平安夜》，传统旋律移至 C 调。[Glad Tidings，1899 年，第 174 页](https://hymnary.org/hymn/GT1899/page/174)。
- 俗称「小星星」的主题，采用 Mozart K.265 主题上声部并移低音区。[Breitkopf & Härtel，1878 年，W.A.M. 265](https://imslp.org/wiki/12_Variations_on_%27Ah%2C_vous_dirai-je_maman%27%2C_K.265%2F300e_%28Mozart%2C_Wolfgang_Amadeus%29)。

无外部录音、现代乐谱扫描或本地音轨随包分发。使用本机音乐前需确认对曲目和录音有本地播放与分析权限。视频导出为静音。

## 公开仓库与再分发

1. 项目持有人于 2026-12-25 选择 Apache-2.0 作为原创代码许可证，并确认原冰湖、封面和手势模型可公开再分发。仓库保留原始第三方材料，不将项目代码许可证扩大至第三方或未另行授权的素材。
2. 对于后续修改、素材替换或再分发，请独立核对相应权利和上游条件，并保留对应许可文件。
3. `package.json` 的 private 标志仅用于阻止误发 npm。请勿提交真实照片、导出的贺卡、个人草稿、完整专属链接或任何访问凭据。部署请使用独立域名和受控的存储桶。
