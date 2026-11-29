import type { SkillContext, SkillDefinition } from "@eastonshay/sara/app/ai/skill/skill.interface";

import { ProductService } from "../modules/product/product.service";

// ProductService 无外部依赖，Skill 运行时直接实例化（不经 Nest DI）
const productService = new ProductService();

function readProjKey(input: unknown): string {
  if (typeof input !== "object" || input === null) {
    throw new Error("project-query: 输入必须是对象且包含 projKey");
  }
  const projKey = (input as { projKey?: unknown }).projKey;
  if (typeof projKey !== "string" || projKey.trim() === "") {
    throw new Error("project-query: projKey 必须为非空字符串");
  }
  return projKey.trim();
}

const skill: SkillDefinition = {
  name: "project-query",
  description: "按 projKey 查询项目配置，返回 ProjectService 真实 JSON（简短、给模型看）",
  inputSchema: {
    type: "object",
    properties: { projKey: { type: "string" } },
    required: ["projKey"],
  },
  async execute(input: unknown, ctx: SkillContext): Promise<unknown> {
    const projKey = readProjKey(input);
    const products = productService.getProductList(projKey);
    if (products.length === 0) {
      throw new Error(`project-query: 项目不存在 projKey=${projKey}`);
    }
    return { projKey, products };
  },
};

export default skill;
