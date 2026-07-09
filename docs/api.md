# API 文档

统一响应格式：

```json
{"code":0,"msg":"ok","data":{}}
```

鉴权：除 `/health`、`/setup/*`、`/auth/*`、`/persona/invite-letter` 外，接口使用 `Authorization: Bearer <token>`。

## Health

- `GET /health`

## Setup

- `GET /setup/status`：数据库连接、是否需要安装。
- `POST /setup/test-llm`：测试 OpenAI 兼容聊天接口。
- `POST /setup/complete`：保存 LLM 配置并创建第一个账户，仅 0 用户时允许。

## Auth

- `POST /auth/register`：邮箱、密码、角色注册。
- `POST /auth/login`：邮箱密码登录。

## Binding

- `POST /binding/create`：老公生成 8 位邀请码。
- `POST /binding/join`：老婆凭邀请码绑定。
- `GET /binding/status`：绑定状态。

## Persona

- `GET /persona/questionnaire`：老公端读取问卷草稿。
- `POST /persona/questionnaire`：保存 25 题问卷。
- `GET /persona/invite-letter?code=xxx`：未登录读取开场白信件。

## Chat

- `POST /chat/send`：老婆端 SSE 流式聊天。
- `GET /chat/history?take=40&cursor=...`：老婆端分页历史。
- `POST /chat/feedback`：点赞/点踩；wrong_fact 可提交正确事实。

## Diary

- `POST /diary`：老公写拼搏日记，当日重复提交覆盖。
- `GET /diary/timeline`：双端时间线；老婆读取会标记已读。
- `POST /diary/:id/reaction`：老婆 reaction，生成老公提醒。

## Miss You

- `POST /miss-you`：老公点“想你了”，每小时限一次。
- `GET /miss-you/latest`：老婆读取最新事件并标记已读。

## Memory Vault

- `GET /memory-vault`：双端回忆库列表。
- `POST /memory-vault`：新增回忆，可带图片 data URL。
- `PATCH /memory-vault/:id`：更新回忆。
- `DELETE /memory-vault/:id`：删除回忆。

## Dashboard

- `GET /dashboard/husband`：老公端仪表盘，只含情绪概况，不含聊天内容。
- `GET /dashboard/wife`：老婆端仪表盘。

## Admin

- `GET /admin/dashboard?password=...`：管理员统计看板。
