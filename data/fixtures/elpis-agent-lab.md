# Elpis Agent 实验室

Elpis Agent 实验室是 elpis-demo 中用于验证 Agent Runtime Harness 的演示页面，入口位于 dashboard 的「Agent 实验室」菜单。

## 菜单说明

- **Chat**：与 project-assistant 对话，页面展示每一步 steps（Skill 调用、Tool 调用、检索命中）。
- **Trace**：粘贴对话返回的 runId，按 runId 回放该次 run 的完整 steps。

## 设计约束

- 编排只能走框架 Orchestrator，demo 中不允许自写 runAgent。
- 业务 Skill（如 project-query）只存在于 demo，不进入框架。
- 实验室页面不新增独立前端工程，统一挂在 elpis-demo 已有的 custom 扩展位。

## 演示口径

- 实验室的知识库内容仅用于检索演示，文档编号为 `elpis-agent-lab.md`。
- 本文件中的「Chat / Trace 两个菜单」是本 fixture 独有的事实，用于验证检索命中与出处引用。
