import type { SkillContext, SkillDefinition } from "@eastonshay/sara/app/ai/skill/skill.interface";

const skill: SkillDefinition = {
  name: "example",
  description: "示例 Skill（空壳）",
  inputSchema: {},
  async execute(input: unknown, ctx: SkillContext): Promise<unknown> {
    return undefined;
  },
};

export default skill;
