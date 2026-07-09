# 安全自查

## 已检查

- 仓库不包含真实 API Key、真实密码、真实个人信息。
- `.env.example` 只包含占位符。
- `uploads/`、`.env`、`node_modules/`、`dist/`、`*.log` 已加入 `.gitignore`。
- seed 数据为完全虚构的“陈磊 / 媛媛”。
- 老公端接口不返回聊天原文，仅返回情绪概况、提醒、日记、承诺状态。
- crisis alert payload 只包含“她现在情绪很低落，给她打个电话吧”，不包含聊天内容。
- Prompt 模板集中在 `apps/server/src/prompts/`，未硬编码在业务 Service 中。
- LLM 配置支持 BYOK，优先读取自托管数据库 `system_settings`。

## 部署者责任

- 生产环境必须替换 `JWT_SECRET`、`ADMIN_PASSWORD`、数据库密码和 LLM Key。
- 生产环境应启用 HTTPS。
- 定期备份数据库和 `uploads/`。
- 如果接入 WebPush、邮件或 IM，请复核通知内容不泄露聊天原文。
