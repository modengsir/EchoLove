import { Injectable } from "@nestjs/common";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { PrismaService } from "../prisma/prisma.service";
import { ChatMessage, CompleteOptions, EmbedOptions, LlmProvider, StreamChatOptions } from "./llm.types";

interface ChatChoice {
  message?: {
    content?: string;
  };
}

interface CompleteResponse {
  choices?: ChatChoice[];
}

interface EmbedResponse {
  data?: Array<{
    embedding?: number[];
  }>;
}

interface LlmConfig {
  provider: string;
  baseUrl: string;
  apiKey: string;
  chatModel: string;
  embeddingModel: string;
}

@Injectable()
export class OpenAICompatibleProvider implements LlmProvider {
  constructor(private readonly prisma: PrismaService) {}

  async complete(messages: ChatMessage[], options: CompleteOptions = {}): Promise<string> {
    const config = await this.loadConfig();
    const response = await this.requestWithRetry<CompleteResponse>("/chat/completions", {
      model: options.model || config.chatModel,
      messages,
      temperature: options.temperature ?? 0.4,
      stream: false
    }, options.timeoutMs, config);

    return response.choices?.[0]?.message?.content?.trim() || "";
  }

  async *streamChat(messages: ChatMessage[], options: StreamChatOptions = {}): AsyncIterable<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
    const signal = options.signal || controller.signal;
    const config = await this.loadConfig();

    try {
      const response = await fetch(this.url("/chat/completions", config), {
        method: "POST",
        headers: this.headers(config),
        body: JSON.stringify({
          model: options.model || config.chatModel,
          messages,
          temperature: options.temperature ?? 0.4,
          stream: true
        }),
        signal
      });

      if (!response.ok || !response.body) {
        throw new BusinessException(BusinessErrorCode.InternalError, `LLM stream request failed: ${response.status}`, 500);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const chunk = this.parseStreamLine(line);
          if (chunk) {
            yield chunk;
          }
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  async embed(input: string, options: EmbedOptions = {}): Promise<number[]> {
    const config = await this.loadConfig();
    const response = await this.requestWithRetry<EmbedResponse>("/embeddings", {
      model: options.model || config.embeddingModel,
      input
    }, options.timeoutMs, config);

    const embedding = response.data?.[0]?.embedding;
    if (!embedding?.length) {
      throw new BusinessException(BusinessErrorCode.InternalError, "Embedding response is empty", 500);
    }
    return embedding;
  }

  private async requestWithRetry<T>(path: string, body: unknown, timeoutMs = 8000, config?: LlmConfig): Promise<T> {
    let lastError: unknown;
    const resolvedConfig = config || (await this.loadConfig());
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(this.url(path, resolvedConfig), {
          method: "POST",
          headers: this.headers(resolvedConfig),
          body: JSON.stringify(body),
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error(`LLM request failed: ${response.status}`);
        }

        return (await response.json()) as T;
      } catch (error) {
        lastError = error;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new BusinessException(
      BusinessErrorCode.InternalError,
      lastError instanceof Error ? lastError.message : "LLM request failed",
      500
    );
  }

  private parseStreamLine(line: string): string | null {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) {
      return null;
    }
    const payload = trimmed.slice("data:".length).trim();
    if (!payload || payload === "[DONE]") {
      return null;
    }
    try {
      const json = JSON.parse(payload) as {
        choices?: Array<{
          delta?: {
            content?: string;
          };
        }>;
      };
      return json.choices?.[0]?.delta?.content || null;
    } catch {
      return null;
    }
  }

  private url(path: string, config: LlmConfig): string {
    return `${config.baseUrl.replace(/\/$/, "")}${path}`;
  }

  private headers(config: LlmConfig): Record<string, string> {
    if (!config.apiKey) {
      return { "Content-Type": "application/json" };
    }
    return { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` };
  }

  private async loadConfig(): Promise<LlmConfig> {
    try {
      const setting = await this.prisma.systemSetting.findUnique({ where: { key: "llm" } });
      if (setting?.value && typeof setting.value === "object" && !Array.isArray(setting.value)) {
        const value = setting.value as Record<string, unknown>;
        return {
          provider: typeof value.provider === "string" ? value.provider : process.env.LLM_PROVIDER || "deepseek",
          baseUrl: typeof value.baseUrl === "string" ? value.baseUrl : process.env.LLM_BASE_URL || "https://api.deepseek.com/v1",
          apiKey: typeof value.apiKey === "string" ? value.apiKey : process.env.LLM_API_KEY || "",
          chatModel: typeof value.chatModel === "string" ? value.chatModel : process.env.LLM_CHAT_MODEL || "deepseek-chat",
          embeddingModel: typeof value.embeddingModel === "string" ? value.embeddingModel : process.env.LLM_EMBEDDING_MODEL || "text-embedding-3-small"
        };
      }
    } catch {
      // 安装向导或迁移前允许回退到 env，避免服务无法启动。
    }
    return {
      provider: process.env.LLM_PROVIDER || "deepseek",
      baseUrl: process.env.LLM_BASE_URL || "https://api.deepseek.com/v1",
      apiKey: process.env.LLM_API_KEY || "",
      chatModel: process.env.LLM_CHAT_MODEL || "deepseek-chat",
      embeddingModel: process.env.LLM_EMBEDDING_MODEL || "text-embedding-3-small"
    };
  }
}
