import { Inject, Injectable } from "@nestjs/common";
import { EmotionMode } from "@prisma/client";
import { LLM_PROVIDER } from "../llm/llm.module";
import { LlmProvider } from "../llm/llm.types";
import { renderEmotionClassifierPrompt } from "../prompts/emotion-classifier.prompt";
import { EmotionRouteResult } from "../prompts/prompt-types";
import keywords from "./emotion-keywords.json";

type KeywordConfig = Record<Exclude<EmotionMode, "chat">, string[]>;

@Injectable()
export class EmotionRoutingService {
  constructor(@Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider) {}

  async route(message: string): Promise<EmotionRouteResult> {
    const hit = this.keywordHit(message);
    if (!hit) {
      return {
        mode: EmotionMode.chat,
        intensity: 1,
        crisisFlag: false
      };
    }

    const prompt = renderEmotionClassifierPrompt(message, `${hit.mode}:${hit.keyword}`);
    try {
      const content = await this.llmProvider.complete([
        {
          role: "system",
          content: prompt
        }
      ]);
      return this.parseClassifierResult(content);
    } catch (error) {
      console.warn("emotion_route_failed", error instanceof Error ? error.message : error);
      return {
        mode: EmotionMode.chat,
        intensity: 1,
        crisisFlag: false
      };
    }
  }

  private keywordHit(message: string): { mode: Exclude<EmotionMode, "chat">; keyword: string } | null {
    const config = keywords as KeywordConfig;
    for (const mode of [EmotionMode.angry, EmotionMode.insecure, EmotionMode.sad, EmotionMode.work_doubt] as const) {
      const keyword = config[mode].find((item) => message.includes(item));
      if (keyword) {
        return { mode, keyword };
      }
    }
    return null;
  }

  private parseClassifierResult(content: string): EmotionRouteResult {
    try {
      const jsonText = this.extractJson(content);
      const parsed = JSON.parse(jsonText) as {
        mode?: string;
        intensity?: number;
        topic_summary?: string;
        crisis_flag?: boolean;
      };

      if (!this.isEmotionMode(parsed.mode)) {
        throw new Error("invalid mode");
      }

      return {
        mode: parsed.mode,
        intensity: this.normalizeIntensity(parsed.intensity),
        topicSummary: typeof parsed.topic_summary === "string" ? parsed.topic_summary : undefined,
        crisisFlag: parsed.crisis_flag === true
      };
    } catch (error) {
      console.warn("emotion_route_invalid_json", error instanceof Error ? error.message : error);
      return {
        mode: EmotionMode.chat,
        intensity: 1,
        crisisFlag: false
      };
    }
  }

  private extractJson(content: string): string {
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}");
    if (start < 0 || end <= start) {
      throw new Error("json not found");
    }
    return content.slice(start, end + 1);
  }

  private isEmotionMode(value: unknown): value is EmotionMode {
    return (
      value === EmotionMode.chat ||
      value === EmotionMode.angry ||
      value === EmotionMode.insecure ||
      value === EmotionMode.sad ||
      value === EmotionMode.work_doubt
    );
  }

  private normalizeIntensity(value: unknown): number {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return 1;
    }
    return Math.min(5, Math.max(1, Math.round(value)));
  }
}
