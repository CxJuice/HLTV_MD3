# HLTV Material 3

为 HLTV.org 提供 Material 3 界面的非官方浏览器扩展。支持浅色和深色主题、比赛与战绩筛选、新闻阅读、战队排名和选手数据对比。

## 安装完整版

1. 打开 [最新发布](https://github.com/CxJuice/HLTV_MD3/releases/latest)，下载文件名含有 **Complete** 的 ZIP 并解压。
2. 在 Chrome 打开 `chrome://extensions/`，开启「开发者模式」，点击「加载已解压的扩展程序」。
3. 选择解压后的 `material-extension` 文件夹，确认其中包含 `manifest.json`。
4. 如已安装同名用户脚本或独立预加载扩展，请先停用它们，再刷新 [HLTV](https://www.hltv.org/)。

完整版已包含预加载和主题脚本，无需额外安装脚本管理器。也可在发布页单独下载 `.user.js` 供用户脚本管理器使用。

## 使用油猴脚本

安装 [Greasy Fork 版](https://greasyfork.org/zh-CN/scripts/611849-hltv-material-3) 后，组件和样式由脚本管理器自动加载。主脚本开始执行时会先隐藏原页，依赖异常时会提供重试和查看原页的选项。

如果浏览器在脚本管理器注入前已经显示了原页，可以同时加载轻量预隐藏扩展。用 Chrome 的「加载已解压的扩展程序」选择 `prepaint-extension` 文件夹，保留油猴脚本并刷新 HLTV 标签页。这个文件夹可用 `npm run build` 生成。请勿同时启用完整扩展。

在原站专用交互页或带有 `hltv-md3-source=1` 的链接中，确认后才会显示原页。浏览器安全验证页会正常显示。预隐藏仅控制页面显示，原站仍可加载数据和运行脚本。

[构建与检查](#构建与检查) · [源码结构](#源码结构)


- **安装脚本**：根目录 `HLTV-Material-3.user.js`。
- **完整扩展**：`material-extension/`，通过浏览器「加载已解压的扩展程序」安装。
- **修改源码**：编辑 `src/`，然后构建；根目录脚本和扩展内 `theme.js` 均为生成文件。

## 构建与检查

安装 Node.js 22 或更新版本。Windows 可以直接双击 `build.py`：首次运行自动安装锁定的开发依赖，然后构建并检查产物。命令行使用：

```powershell
npm ci --ignore-scripts
npm run build
npm run check
npm test
```

`npm run watch` 监听 `src/`，保存后更新完整脚本。修改 `package.json` 的版本后重新启动监听。使用现有油猴外部文件跟踪时仍然跟踪根目录脚本。

浏览器回归需要 Python 的 Playwright 和 Microsoft Edge：

```powershell
python -m pip install -r tests/requirements.txt
npm run test:ui
npm run test:components
python tests/test_modular_runtime.py
```

资料页另有不启动外部浏览器的回归夹具：双击 `tests/serve_team_info.py`，在内部浏览器打开终端打印的本地地址，点击 `Run regression checks`。它覆盖七个面板的新旧 DOM、动态标签、完整行数、新闻分页、贴纸、照片、FAQ、排名及缺失分区；结果直接显示在页面中。

`check` 检查未解析标识符、模块/样式接入、路由与构建器、组件目录导出、组件依赖方向、CSS 语法，以及产物同步。它还禁止页面绕过组件 API 创建 `md-*` 元素，并检查预绘制入口可作为独立普通脚本执行。报告位于 `output/build/`。

发布包可用 `python scripts/package.py` 生成，包含完整脚本、完整扩展 ZIP 和模块化源码 ZIP，并记录 SHA-256。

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
