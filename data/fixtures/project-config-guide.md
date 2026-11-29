# jd 项目配置指南

本文档描述 jd 项目在 elpis-demo 中的配置契约，供 project-assistant 回答配置类问题时引用。

## homePage 契约

- jd 项目的首页数据只允许走单一路径 `homePage`，由 `project-query` 返回的 `homePage` 字段承载。
- 禁止双路径：同一项目不得同时保留旧版首页路径与 `homePage` 路径，否则首页渲染会出现数据来源不一致。
- 新增首页模块时，只能扩展 `homePage` 下的 `modules` 数组，不得新增顶层首页字段。

## 查询方式

- 按 `projKey` 查询项目配置，`projKey` 为 jd 项目的唯一键。
- 查询结果为空时，应说明「未找到该项目配置」，不得推断默认值。

## 维护规则

- 修改 homePage 契约需要同步更新本文档，并在变更说明中注明影响的页面。
- 本文档中的契约条目是 fixture 专有内容，用于验证 RAG 检索与出处引用。
