# Minecraft SAPI 中文补全库

面向中文开发者的 Minecraft Bedrock Script API TypeScript 补全库。

本项目对 `@minecraft/*` 类型声明中的自然语言说明进行了中文化，并参考 ProjectXero SAPI 文档补齐了当前补全库缺失的模块与新版导出，便于在 VS Code 等编辑器中直接阅读中文补全提示。

## 内容范围

已汉化并补齐的模块：

| 模块 | 说明 |
| --- | --- |
| `@minecraft/common` | 通用错误和基础类型 |
| `@minecraft/server` | 世界、实体、方块、物品、事件等核心 Script API |
| `@minecraft/server-admin` | 专用服务器管理相关 API |
| `@minecraft/server-gametest` | GameTest 测试相关 API |
| `@minecraft/server-graphics` | 图形与 Vibrant Visuals 相关 API |
| `@minecraft/server-net` | 专用服务器网络请求相关 API |
| `@minecraft/server-ui` | 表单 UI 相关 API |
| `@minecraft/vanilla-data` | 原版方块、物品、实体等枚举数据 |
| `@minecraft/debug-utilities` | 调试工具 API |
| `@minecraft/diagnostics` | 诊断 API |
| `@minecraft/math` | 数学工具类型 |
| `@minecraft/server-editor` | 编辑器相关 API |

`@minecraft/server-graphics` 使用合并策略：导入 ProjectXero 新版 API，同时保留本地旧版 `Atmospherics` 与 `atmosphere` 导出，避免丢失既有补全项。

## 汉化原则

- 只翻译自然语言说明，包括 TSDoc 注释、README、参数说明、返回值说明和异常说明。
- 不翻译 API 符号、包名、类名、接口名、枚举成员、属性名、方法名、类型参数、字符串 ID 和 `minecraft:*` 标识符。
- 不翻译 `@example` 和代码块，确保示例仍可复制使用。
- 保留 `@remarks`、`@param`、`@returns`、`@throws`、`@beta` 等 TSDoc 标签。
- Minecraft 术语优先使用中文社区常见表达，例如 entity=实体、block=方块、dimension=维度、item stack=物品堆、inventory=物品栏、tick=刻。
- `@minecraft/vanilla-data` 的枚举成员和值保持原样，只翻译枚举说明，避免影响补全和常量使用。

更详细的维护说明见 [LOCALIZATION_NOTES.md](./LOCALIZATION_NOTES.md)。

## 使用方式

将本项目中的 `node_modules/@minecraft` 放入你的脚本项目依赖目录后，TypeScript/VS Code 会读取其中的 `index.d.ts` 作为补全来源。

如果你的项目已经安装了官方 `@minecraft/*` 包，请注意重新执行 `npm install` 可能会覆盖本项目提供的汉化声明文件。

## 对照来源

本项目参考并复用了以下 MIT 开源项目和官方包内容：

- ProjectXero SAPI 文档站：<https://projectxero.top/sapi/>
- ProjectXero 仓库：<https://github.com/XeroAlpha/sapi-typedoc>
- NPM `@minecraft/*` 类型声明包：<https://www.npmjs.com/search?q=%40minecraft>

ProjectXero 仓库使用 MIT License。MIT License 允许使用、复制、修改、合并、发布、分发、再授权和销售副本，但分发时必须保留版权声明和许可文本。

第三方版权和许可声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。分发本补全库时请同时保留 `LICENSE` 与 `THIRD_PARTY_NOTICES.md`。

## 开源协议

本项目新增的整理、脚本和汉化内容以 MIT License 开源，见 [LICENSE](./LICENSE)。

Minecraft、Mojang、Microsoft 及相关名称和标识归其各自权利人所有。本项目不是 Mojang 或 Microsoft 的官方项目。
