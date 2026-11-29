# prompts

业务侧 system prompt 目录。每个 prompt 一个文件，文件名以 `.prompt.ts` 结尾。

## 约定

- 文件名：`<name>.prompt.ts`，例如 `project-assistant.prompt.ts`
- 导出 system prompt 字符串（具名导出，`export const ...: string`）
- 只放提示词文本，不放业务逻辑、不做模型调用

```typescript
export const systemPrompt: string = "你是一个示例助手。";
```

## 构建

- `npm run build:modules` 通过 `tsconfig.json` 的 `include` 编译本目录
- 产物输出到 `dist/prompts/*.js`
