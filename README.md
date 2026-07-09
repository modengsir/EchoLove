# EchoLove 回声爱人

> 他没空说的爱，AI替他说给你听——开源 AI 情感分身，数据完全自托管。

EchoLove 是一个为长期加班的 AI 从业者、程序员、创业者家庭设计的开源网站。老公用 25 题问卷写下性格、口头禅、哄人方式、拼搏初心和真实承诺，系统生成一个“他亲手为你做的礼物”。当他忙到没法及时陪伴时，分身替他陪妻子聊天、安抚情绪、展示拼搏日记、投喂共同回忆。

它不是替代品。它只做一件事：让对方在孤单、委屈、想被看见的时候，感到自己仍然被爱、被理解、被记挂。

## 截图

> 占位：门户首页 / 老公端问卷 / 老婆端聊天 / 拼搏时间线 / 回忆库 / 安装向导

## 核心特性

- 双端角色：老公端填写人格问卷、写 30 秒拼搏日记、发送“想你了”；老婆端聊天、看日记、看回忆、校准回复。
- 7 层人格引擎：身份锚定、人格复刻、事实档案、动态记忆、情绪策略、安全红线、实时情境。
- 情绪路由：关键词低成本初筛，必要时 LLM 分类为 chat / angry / insecure / sad / work_doubt。
- 安全过滤：不代做新承诺，不撒谎，不自曝“语言模型”，重大问题引导真人沟通。
- RAG 记忆：PostgreSQL 16 + pgvector，按相关度、重要性、时间衰减召回。
- BYOK：DeepSeek、Kimi、通义、OpenRouter、Ollama 等 OpenAI 兼容接口。
- 自托管：Docker Compose 一键启动，数据留在自己的服务器。

## 10 分钟部署

```bash
git clone https://github.com/your-name/echolove.git
cd echolove
cp .env.example .env
# 编辑 .env，把 replace_with_* 改成你的实际配置
docker compose up -d
```

打开 http://localhost:3000，首次启动会进入 `/setup`：

1. 检测数据库连接
2. 填写 LLM Provider 配置并测试连接
3. 创建第一个账户

更多部署细节见 [docs/deploy.md](docs/deploy.md)。

## 7 层人格引擎

```mermaid
flowchart TD
  A["L1 身份锚定"] --> B["L2 人格复刻"]
  B --> C["L3 事实档案"]
  C --> D["L4 动态记忆"]
  D --> E["L5 情绪策略"]
  E --> F["L6 安全红线"]
  F --> G["L7 实时情境"]
  G --> H["LLM 回复"]
  H --> I["输出安全过滤"]
  I --> J["SSE 流式聊天"]
```

详细设计见 [docs/prompt-engine.md](docs/prompt-engine.md)。

## 配置说明

EchoLove 默认读取 `.env`，安装向导中的 LLM 配置会写入 `system_settings` 表，并优先于 env 生效。

常见 Provider 配置见 [docs/llm-providers.md](docs/llm-providers.md)。

## Roadmap

- V2 语音克隆：把文字回复升级为“像他一样说话”的语音。
- V2 亲子分身：给忙碌父母和孩子之间建立安全陪伴模式。
- V2 微信集成：通过企业微信 / Webhook 接入真实消息渠道。
- V2 更强校准：把老婆端反馈沉淀成可解释的长期风格规则。

## 贡献

欢迎提交 Issue 和 PR。请先阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，提交信息遵循 Conventional Commits。

## 协议

AGPL-3.0-only。个人和家庭自托管使用完全自由；如需商用闭源授权，请联系作者。

## 隐私声明

EchoLove 是自托管产品，数据责任归部署者。项目默认坚持夫妻数据隔离：老公端永远不能查看聊天原文，只能看到情绪概况和必要提醒。涉及严重心理危机时，产品会引导寻求真人帮助。
