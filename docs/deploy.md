# 部署指南

## 本地开发

```bash
corepack enable
pnpm install
cp .env.example .env
docker compose up -d db
pnpm prisma:generate
pnpm prisma:migrate:deploy
pnpm dev
```

前端：http://localhost:3000

后端：http://localhost:3001/health

如需虚构测试数据，可额外执行：

```bash
pnpm prisma:seed
```

## Docker Compose

```bash
cp .env.example .env
# 编辑 .env，把 replace_with_* 改成你的实际配置
docker compose up -d
```

首次访问任意页面会跳转到 `/setup`。完成安装向导后，LLM 配置写入 `system_settings` 表。

## 云平台

推荐最小规格：

- 2 CPU / 2GB RAM
- 20GB SSD
- Docker + Docker Compose
- 域名反代到 web 容器 3000 端口

部署建议：

- 使用 HTTPS。
- `.env` 不提交仓库。
- `JWT_SECRET` 和 `ADMIN_PASSWORD` 用随机长字符串。
- 定期备份 PostgreSQL 数据卷和 `uploads/`。

## 环境变量

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `NODE_ENV` | 运行环境 | `production` |
| `POSTGRES_USER` | 数据库用户名 | `echolove` |
| `POSTGRES_PASSWORD` | 数据库密码 | 占位符，部署时替换 |
| `POSTGRES_DB` | 数据库名 | `echolove` |
| `POSTGRES_PORT` | 宿主机映射端口 | `5432` |
| `DATABASE_URL` | Prisma 连接串 | `postgresql://...` |
| `SERVER_PORT` | 后端宿主机端口 | `3001` |
| `WEB_PORT` | 前端宿主机端口 | `3000` |
| `JWT_SECRET` | JWT 签名密钥 | 随机长字符串 |
| `ADMIN_PASSWORD` | `/admin` 看板密码 | 随机长字符串 |
| `LLM_PROVIDER` | 默认 Provider | `deepseek` |
| `LLM_BASE_URL` | OpenAI 兼容 Base URL | `https://.../v1` |
| `LLM_API_KEY` | 用户自己的 Key | 不要提交 |
| `LLM_CHAT_MODEL` | 聊天模型 | Provider 模型名 |
| `LLM_EMBEDDING_MODEL` | Embedding 模型 | Provider 模型名 |

## 健康检查

```bash
curl http://localhost:3001/health
```

期望返回：

```json
{"code":0,"msg":"ok","data":{"status":"ok"}}
```
