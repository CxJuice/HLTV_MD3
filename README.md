# HLTV Material 3

为 HLTV.org 提供 Material 3 界面的非官方浏览器扩展。支持浅色和深色主题、比赛与战绩筛选、新闻阅读、战队排名和选手数据对比。

## 界面语言 / Language

默认跟随浏览器的首选语言。中文环境使用简体中文，其他语言使用英文。在「插件设置 → 外观 → 界面语言」中可选择「跟随浏览器」「简体中文」或「English」。保存后立即生效，恢复默认设置会重新跟随浏览器。

翻译在本地完成，覆盖导航、筛选、状态、常用数据标签及部分活动说明。新闻正文、用户评论、专有名称和未收录的文字保留原文。

Go to **Plugin settings → Appearance → Language** to follow the browser or choose English or Simplified Chinese. Save to apply the change without reloading the page.

## 设置与栏目状态

从 2.16.165 起，暴力猴单文件版、Greasy Fork 版和完整版扩展在同一浏览器配置、同一 HLTV 站点下，通过站点本地存储共享界面设置和最近 500 条栏目展开记录。点击「保存」会写入设置，展开或收起栏目时会自动记录。脚本版也会在脚本管理器中保存一份。

从旧版迁移时，请先原位更新保有设置的那份脚本，打开一次 HLTV 首页后再切换安装版本。新版会用当前脚本的旧设置补齐站点中缺少的项目。不同脚本无法直接读取彼此的私有存储。禁用或清除站点存储会影响跨版本共享。

## 在 Edge 中使用暴力猴

只安装 `HLTV-Material-3-VM-版本号.user.js`。暴力猴使用默认 `auto` 即可，直接打开普通 HLTV 链接。请停用旧的 Prepaint 脚本、其他同类脚本及扩展，以免重复运行。双脚本版的 VM 主脚本可以原位更新。若曾手动覆盖运行时机，请恢复脚本默认值 `document-start`。

GitHub 的 VM 版将组件和样式压缩在同一文件里，启动时无需下载代码。暴力猴交付脚本后先应用遮罩，再解压并从本地 Blob 加载界面模块。若浏览器已经绘制原页，脚本无法消除已经显示的帧。若页面策略禁止加载 Blob 模块或解压失败，遮罩会保留并显示重试选项。

### 站内单页导航

首次启动完成后，普通左键点击会保留顶层页面。脚本在后台读取目标 HTML，移除原站脚本和内联事件，重绘后更新地址栏。普通赛程页支持置顶、取消置顶和保存失败后的回滚。前进、后退仍然使用浏览器历史记录。

实时比赛、Major、选手奖项、皮肤等需要原站脚本的页面在同源子页面中运行。脚本只接管顶层和自己创建的直接子页面。加载期间子页面不可见，主题就绪后才显示。若站点禁止嵌入，可重试或留在当前页面。选择「整页加载」会重新启动脚本，可能短暂显示原站。

首次直达、刷新和新标签页仍取决于暴力猴的注入时机。登录认证、下载、外部链接以及需要确认的原站专用交互保留独立流程。安全验证页需要在正常浏览器页面完成验证。

双击 `build.py` 或执行 `npm run build` 后，在 `output/release/` 中获取单文件版。`npm run check` 会检查内嵌模块并将解压结果写入 `output/build/violentmonkey-theme.mjs`，便于核对。Greasy Fork 版使用相同的站内导航逻辑，执行 `npm run build:greasyfork` 可单独构建。两种版本任选其一即可。

## 安装完整版

1. 打开 [最新发布](https://github.com/CxJuice/HLTV_MD3/releases/latest)，下载文件名含有 **Complete** 的 ZIP 并解压。
2. 在 Chrome 打开 `chrome://extensions/`，开启「开发者模式」，点击「加载已解压的扩展程序」。
3. 选择解压后的 `material-extension` 文件夹，确认其中包含 `manifest.json`。
4. 如已安装同名用户脚本或独立预加载扩展，请先停用它们，再刷新 [HLTV](https://www.hltv.org/)。

完整版已包含预加载和主题脚本，无需额外安装脚本管理器。也可在发布页单独下载 `.user.js` 供用户脚本管理器使用。

## 使用油猴脚本

安装 [Greasy Fork 版](https://greasyfork.org/zh-CN/scripts/611849-hltv-material-3) 后，组件和样式由脚本管理器自动加载。主脚本开始执行时会先隐藏原页，依赖异常时会提供重试和查看原页的选项。

在原站专用交互页或带有 `hltv-md3-source=1` 的链接中，确认后才会显示原页。浏览器安全验证页会正常显示。预隐藏仅控制页面显示，原站仍可加载数据和运行脚本。

## 构建与检查

安装 Node.js 22 或更新版本。Windows 可以直接双击 `build.py`：首次运行自动安装锁定的开发依赖，然后构建并检查产物。命令行使用：

```powershell
npm ci --ignore-scripts
npm run build
npm run check
npm run build:greasyfork
```

`npm run watch` 监听 `src/`，保存后更新完整脚本。修改 `package.json` 的版本后重新启动监听。使用现有油猴外部文件跟踪时仍然跟踪根目录脚本。

`check` 检查未解析标识符、模块/样式接入、路由与构建器、组件目录导出、组件依赖方向、CSS 语法，以及产物同步。它还禁止页面绕过组件 API 创建 `md-*` 元素，并检查预绘制入口可作为独立普通脚本执行。报告位于 `output/build/`。

构建生成的完整扩展位于 `material-extension/`。GitHub 发布页提供完整扩展 ZIP 和暴力猴单文件脚本。测试夹具、录屏及本地打包工具不随源码发布。

### 发布与 Greasy Fork 同步

更新版本号并将源码推送到 `main` 后，在已登录 GitHub CLI 的环境运行 `python build.py --release`。命令会检查源码和构建产物，将完整扩展 ZIP、暴力猴脚本和 Greasy Fork 同步脚本上传到草稿，然后发布 `v<版本号>`。只想本地打包时运行 `python build.py --package`。双击仍只执行普通构建与检查。

仓库 Webhook 仅订阅 Release 事件。若在 GitHub 网页发布，请在**发布前**将 `output/release/HLTV-Material-3-GreasyFork.user.js` 以原文件名附到草稿。Greasy Fork 在发布时按文件名查找附件，事后补传不会重新触发发布事件。普通 push 不会同步。

同步范围为[主脚本](https://greasyfork.org/zh-CN/scripts/611849-hltv-material-3)。如果组件库或样式库的哈希发生变化，构建会中止。先在 Greasy Fork 更新对应的库，再更新 `scripts/build-greasyfork.mjs` 中锁定的地址和哈希。

## 源码结构

| 目录 | 责任 |
| --- | --- |
| `src/main.js` | 文档启动、原站退出开关、重复引擎保护 |
| `src/core/` | 路由契约、构建分派、SPA 事务、资源生命周期、主题、存储与样式注入 |
| `src/layout/` | 页面外壳、排版、公共布局契约、响应式布局 |
| `src/components/foundation/` | DOM、Material 注册、ID、SVG、文字和 tokens |
| `src/components/actions/`、`selection/`、`inputs/` | 按钮、图标按钮、FAB、选择与输入控件 |
| `src/components/navigation/`、`containment/`、`collections/`、`communication/` | 导航、卡片各部件、列表/表格、进度与反馈 |
| `src/components/hltv/` | 比分、赛程、资料子面板、签表、统计图等业务组合组件及同目录样式 |
| `src/components/app/`、`state/`、`styles/` | 应用导航与页脚、折叠持久化、按原顺序装载组件样式 |
| `src/components/catalog.json` | 32 项组件/部件契约、支持变体与实现类型 |
| `src/data/` | 原站 DOM 数据与图片提取 |
| `src/pages/` | 各功能页面及其专属交互 |
| `src/styles/` | 预绘制、外壳、排版和公共布局 CSS；组件 CSS 与组件放在一起 |
| `src/vendor/` | 保留原版 Material Web 2.5.0 与许可证 |
| `src/extension/` | 预绘制启动脚本 |
| `scripts/` | 构建及结构检查 |
