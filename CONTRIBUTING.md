# 贡献指南

谢谢你愿意参与 EchoLove。

## 开发约定

- 使用 pnpm workspace。
- TypeScript 严格模式。
- 后端 DTO 必须使用 `class-validator`。
- Prompt 模板必须放在 `apps/server/src/prompts/`。
- 业务查询必须带 `bindingId`，老公端永远不能返回聊天原文。
- 提交信息遵循 Conventional Commits，例如 `feat: add setup wizard`。

## 本地验证

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## PR 要求

- 描述改动背景。
- 标注涉及的角色端和接口。
- 说明是否影响隐私边界。
- 提供测试结果。
