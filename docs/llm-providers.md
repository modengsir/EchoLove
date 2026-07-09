# LLM Provider 配置

EchoLove 使用 OpenAI 兼容格式，支持 BYOK。安装向导写入的数据库配置优先于 `.env`。

## DeepSeek

```env
LLM_PROVIDER=deepseek
LLM_BASE_URL=https://api.deepseek.com/v1
LLM_API_KEY=sk-...
LLM_CHAT_MODEL=deepseek-chat
LLM_EMBEDDING_MODEL=your_embedding_model
```

## Kimi / 月之暗面

```env
LLM_PROVIDER=kimi
LLM_BASE_URL=https://api.moonshot.cn/v1
LLM_API_KEY=sk-...
LLM_CHAT_MODEL=moonshot-v1-8k
LLM_EMBEDDING_MODEL=your_embedding_model
```

## 通义千问

```env
LLM_PROVIDER=tongyi
LLM_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
LLM_API_KEY=sk-...
LLM_CHAT_MODEL=qwen-plus
LLM_EMBEDDING_MODEL=text-embedding-v3
```

## OpenRouter

```env
LLM_PROVIDER=openrouter
LLM_BASE_URL=https://openrouter.ai/api/v1
LLM_API_KEY=sk-or-...
LLM_CHAT_MODEL=openai/gpt-4o-mini
LLM_EMBEDDING_MODEL=openai/text-embedding-3-small
```

## Ollama

Docker 部署时，Base URL 通常使用：

```env
LLM_PROVIDER=ollama
LLM_BASE_URL=http://host.docker.internal:11434/v1
LLM_API_KEY=
LLM_CHAT_MODEL=qwen2.5:7b
LLM_EMBEDDING_MODEL=nomic-embed-text
```

## 注意

- Provider 必须支持 `/chat/completions`。
- RAG 最好使用 1024 维 embedding；如果维度不匹配，系统会自动退回非向量召回。
- 没有配置 Key 时，网站可启动并进入安装向导，但聊天会提示 LLM 配置错误。
