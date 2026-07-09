# EchoLove

> The love he has no time to say, spoken by AI for him — an open-source emotional digital twin, fully self-hosted.

EchoLove is an open-source website for families where one partner is often busy with AI, programming, or startup work. The husband fills out a 25-question profile covering personality, catchphrases, comforting style, work motivation, memories, and real promises. EchoLove then creates a digital persona as a gift, not a replacement.

When he is too busy to respond, the persona can chat with his wife, comfort her, show his daily work diary, and surface shared memories while staying honest about its nature.

## Screenshots

> Placeholder: landing page / husband questionnaire / wife chat / diary timeline / memory vault / setup wizard

## Features

- Two roles: husband writes persona data, diary entries, and “miss you” events; wife chats, reads diaries, browses memories, and calibrates replies.
- 7-layer persona engine: identity anchor, persona style, factual profile, dynamic memory, emotion strategy, safety rules, realtime context.
- Emotion routing: cheap keyword pass first, LLM classifier only when needed.
- Safety filter: no fake promises, no lying, no “as an AI language model”, and sensitive issues are routed to real human communication.
- RAG memory: PostgreSQL 16 + pgvector with relevance, importance, and time decay scoring.
- BYOK LLM support: DeepSeek, Kimi, Tongyi, OpenRouter, Ollama, and other OpenAI-compatible APIs.
- Self-hosted by default with Docker Compose.

## Quick Start

```bash
git clone https://github.com/your-name/echolove.git
cd echolove
cp .env.example .env
# Edit .env and replace all replace_with_* placeholders
docker compose up -d
```

Open http://localhost:3000. The first visit redirects to `/setup`, where you configure the database, LLM provider, and first account.

## Architecture

```mermaid
flowchart TD
  A["Next.js Web"] --> B["NestJS API"]
  B --> C["PostgreSQL + pgvector"]
  B --> D["OpenAI-Compatible LLM"]
  B --> E["Prompt Engine"]
  E --> F["Safety Filter"]
```

## License

AGPL-3.0-only. Personal and family self-hosted use is free. For commercial closed-source licensing, contact the author.

## Privacy

EchoLove is self-hosted. Data responsibility belongs to the deployer. The husband role cannot read chat content; only emotion summaries and necessary reminders are exposed. In severe emotional crisis scenarios, the product guides users toward real human help.
