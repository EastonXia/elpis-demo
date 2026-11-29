import type { AgentDefinition } from "@eastonshay/sara/app/ai/agent/agent.interface";

import { systemPrompt } from "../prompts/project-assistant.prompt";

const agent: AgentDefinition = {
  name: "project-assistant",
  skills: ["project-query"],
  tools: ["service.invoke", "list_directory", "retrieve"],
  prompt: systemPrompt,
};

export default agent;
