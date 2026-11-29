# skills

业务侧 Skill 目录。每个 Skill 一个文件，文件名以 `.skill.ts` 结尾。

## 约定

- 文件名：`<name>.skill.ts`，例如 `project-query.skill.ts`
- 默认导出 `SkillDefinition`，类型从 `@eastonshay/sara/app/ai/skill/skill.interface` 引入（临时路径，待 `@fsiaonma/elpis` 发布后切换）
- `execute(input: unknown, ctx: SkillContext)` 的参数必须显式标注类型，禁止隐式 `any`
- 只写 Skill 自身的能力声明与执行逻辑；编排（何时调用、调用几轮）由框架 Orchestrator 负责，不在这里写

```typescript
import type { SkillContext, SkillDefinition } from "@eastonshay/sara/app/ai/skill/skill.interface";

const skill: SkillDefinition = {
  name: "example",
  description: "示例 Skill",
  inputSchema: {},
  async execute(input: unknown, ctx: SkillContext): Promise<unknown> {
    return undefined;
  },
};

export default skill;
```

## 构建

- `npm run build:modules` 通过 `tsconfig.json` 的 `include` 编译本目录
- 产物输出到 `dist/skills/*.js`
