# agents

业务侧 Agent 声明目录。每个 Agent 一个文件，文件名以 `.agent.ts` 结尾。

## 约定

- 文件名：`<name>.agent.ts`，例如 `project-assistant.agent.ts`
- 默认导出 `AgentDefinition`，类型从 `@eastonshay/sara/app/ai/agent/agent.interface` 引入（临时路径，待 `@fsiaonma/elpis` 发布后切换）
- Agent 是纯声明：只声明用哪些 skill / tool，以及提示词与模型选择（`prompt` 可引用 `app/prompts/` 中的导出）
- 不写执行逻辑：禁止在这里调用模型、循环调用 Skill 或自写 `runAgent()`，编排统一由框架 Orchestrator 完成

```typescript
import type { AgentDefinition } from "@eastonshay/sara/app/ai/agent/agent.interface";

const agent: AgentDefinition = {
  name: "example",
  skills: [],
  tools: [],
  prompt: "",
};

export default agent;
```

## 构建

- `npm run build:modules` 通过 `tsconfig.json` 的 `include` 编译本目录
- 产物输出到 `dist/agents/*.js`
