# Minecraft SAPI 补全库汉化说明

本次汉化以“中文开发者可直接阅读补全说明，同时不破坏 TypeScript API”为边界。

## 汉化要点

- 只汉化自然语言说明：TSDoc 注释、README 文本、参数说明、返回值说明、异常说明。
- 不翻译 API 符号：包名、类名、接口名、枚举成员、属性名、方法名、类型参数、字符串 ID、`minecraft:*` 标识符保持原样。
- 不翻译示例代码：`@example` 和代码块内容保持语法可复制。
- 保留 TSDoc 标签：`@remarks`、`@param`、`@returns`、`@throws`、`@beta` 等标签名保持原样。
- Minecraft 术语优先统一为中文社区常用表达，例如 entity=实体、block=方块、dimension=维度、item stack=物品堆、inventory=物品栏、tick=刻。
- `@minecraft/vanilla-data` 的枚举成员和值不改，只翻译枚举说明，避免影响补全和常量使用。

## 对照来源

- ProjectXero SAPI 文档站：`https://projectxero.top/sapi/`
- ProjectXero 翻译仓库：`https://github.com/XeroAlpha/sapi-typedoc/tree/main`

本地声明文件已按 ProjectXero `translated/*.d.ts` 对照补齐。ProjectXero 版本为 `1.26.40-preview.29` 系列，因此部分模块比原本安装的 npm 包更新。

## 补全范围

原有模块均已汉化并补齐新版导出：

- `@minecraft/common`
- `@minecraft/server`
- `@minecraft/server-admin`
- `@minecraft/server-gametest`
- `@minecraft/server-graphics`
- `@minecraft/server-net`
- `@minecraft/server-ui`
- `@minecraft/vanilla-data`

额外补入 ProjectXero 中存在、原本本地缺失的模块：

- `@minecraft/debug-utilities`
- `@minecraft/diagnostics`
- `@minecraft/math`
- `@minecraft/server-editor`

`@minecraft/server-graphics` 采用合并策略：导入 ProjectXero 新版 API，同时保留本地旧版 `Atmospherics` 与 `atmosphere` 导出，避免丢失既有补全项。

## 校验

已通过 TypeScript 导入校验，覆盖全部本地 `@minecraft/*` 模块。也检查了翻译占位符残留和高频坏词残留。
