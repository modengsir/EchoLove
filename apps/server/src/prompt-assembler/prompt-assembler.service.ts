import { Injectable } from "@nestjs/common";
import { EmotionMode, FactSource, Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  DiaryPromptItem,
  EmotionRouteResult,
  PersonaFactPromptItem,
  PersonaPromptData,
  PromiseItem,
  PromptRuntimeContext,
  RetrievedMemoryPromptItem
} from "../prompts/prompt-types";
import { formatDate } from "../prompts/prompt-render.utils";
import { assemblePromptFromData } from "./prompt-assembler.utils";

@Injectable()
export class PromptAssemblerService {
  constructor(private readonly prisma: PrismaService) {}

  async assemble(
    bindingId: string,
    emotionResult: EmotionRouteResult,
    retrievedMemories: RetrievedMemoryPromptItem[],
    context: PromptRuntimeContext = {}
  ) {
    const now = context.now || new Date();
    const data = await this.loadPromptData(bindingId, now);
    return assemblePromptFromData(bindingId, data, emotionResult, retrievedMemories, {
      ...context,
      now
    });
  }

  private async loadPromptData(bindingId: string, now: Date): Promise<PersonaPromptData> {
    const [
      profile,
      facts,
      wifeCalibration,
      styleCorrections,
      recentDiaries,
      todayDiary,
      emotionLogs,
      latestMissYou
    ] = await Promise.all([
      this.prisma.personaProfile.findUnique({ where: { binding_id: bindingId } }),
      this.prisma.personaFact.findMany({
        where: { binding_id: bindingId, is_active: true },
        orderBy: [{ source: "desc" }, { created_at: "desc" }]
      }),
      this.prisma.wifeCalibration.findUnique({ where: { binding_id: bindingId } }),
      this.prisma.styleCorrection.findMany({
        where: { binding_id: bindingId, is_active: true, trigger_count: { gte: 3 } },
        orderBy: [{ trigger_count: "desc" }, { updated_at: "desc" }]
      }),
      this.prisma.diaryEntry.findMany({
        where: { binding_id: bindingId },
        orderBy: { diary_date: "desc" },
        take: 3
      }),
      this.prisma.diaryEntry.findUnique({
        where: {
          binding_id_diary_date: {
            binding_id: bindingId,
            diary_date: this.startOfUtcDay(now)
          }
        }
      }),
      this.prisma.emotionLog.findMany({
        where: {
          binding_id: bindingId,
          log_date: {
            gte: new Date(now.getTime() - 14 * 86400000)
          }
        },
        orderBy: { log_date: "desc" }
      }),
      this.prisma.missYouEvent.findFirst({
        where: { binding_id: bindingId },
        orderBy: { created_at: "desc" }
      })
    ]);

    const promptFacts = facts
      .sort((left, right) => {
        if (left.source === FactSource.correction && right.source !== FactSource.correction) {
          return -1;
        }
        if (right.source === FactSource.correction && left.source !== FactSource.correction) {
          return 1;
        }
        return right.created_at.getTime() - left.created_at.getTime();
      })
      .map<PersonaFactPromptItem>((fact) => ({
        type: fact.fact_type,
        content: fact.content,
        date: formatDate(fact.fact_date) || undefined,
        recurring: fact.recurring,
        source: fact.source
      }));

    return {
      husbandName: profile?.husband_name || undefined,
      personalityType: profile?.personality_type || undefined,
      speechStyle: profile?.speech_style || undefined,
      catchphrases: this.stringArray(profile?.catchphrases),
      wifeNicknames: this.stringArray(profile?.wife_nicknames),
      husbandNickname: profile?.husband_nickname || undefined,
      forbiddenPhrases: this.stringArray(profile?.forbidden_phrases),
      coaxingStyle: profile?.coaxing_style || undefined,
      emojiStyle: profile?.emoji_style || undefined,
      jobDescription: profile?.job_description || undefined,
      workSchedule: profile?.work_schedule || undefined,
      motivationQuote: profile?.motivation_quote || undefined,
      promises: this.promiseArray(profile?.promises, now),
      forbiddenTopics: this.stringArray(profile?.forbidden_topics),
      styleCorrections: styleCorrections.map((item) => item.correction),
      facts: promptFacts,
      recentDiaries: recentDiaries.map((diary) => this.toDiaryPromptItem(diary)),
      todayDiary: todayDiary ? this.toDiaryPromptItem(todayDiary) : undefined,
      wifeCalibration: wifeCalibration
        ? {
            wantsToHearWhenAngry: wifeCalibration.wants_to_hear_when_angry || undefined,
            wantsToHearWhenInsecure: wifeCalibration.wants_to_hear_when_insecure || undefined,
            insecureMoments: wifeCalibration.insecure_moments || undefined,
            hisWarmestBehaviors: wifeCalibration.his_warmest_behaviors || undefined,
            hisUnsaidTenderness: wifeCalibration.his_unsaid_tenderness || undefined,
            expectedCoaxing: wifeCalibration.expected_coaxing || undefined
          }
        : undefined,
      emotionLogs: emotionLogs.map((log) => ({
        date: formatDate(log.log_date) || "最近",
        dominantMode: log.dominant_mode,
        avgIntensity: log.avg_intensity,
        msgCount: log.msg_count,
        summary: log.summary
      })),
      latestMissYou: latestMissYou
        ? {
            createdAt: latestMissYou.created_at.toISOString(),
            contextNote: latestMissYou.context_note || undefined
          }
        : undefined,
      todayAnniversaries: promptFacts.filter((fact) => fact.recurring && this.isSameMonthDay(fact.date, now))
    };
  }

  private toDiaryPromptItem(diary: {
    diary_date: Date;
    raw_content: string;
    translated_content: string | null;
    overtime_hours: number;
    work_tags: Prisma.JsonValue;
  }): DiaryPromptItem {
    return {
      date: formatDate(diary.diary_date) || "最近",
      rawContent: diary.raw_content,
      translatedContent: diary.translated_content || undefined,
      overtimeHours: diary.overtime_hours,
      workTags: this.stringArray(diary.work_tags)
    };
  }

  private stringArray(value?: Prisma.JsonValue | null): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean);
  }

  private promiseArray(value: Prisma.JsonValue | null | undefined, now: Date): PromiseItem[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .map((item): PromiseItem | null => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return null;
        }
        const record = item as Record<string, unknown>;
        const content = typeof record.content === "string" ? record.content.trim() : "";
        const validUntil = typeof record.valid_until === "string" ? record.valid_until : undefined;
        const rawStatus = typeof record.status === "string" ? record.status : "active";
        const status = rawStatus === "active" && this.isExpired(validUntil, now) ? "expired" : rawStatus;

        if (!content) {
          return null;
        }

        return {
          content,
          validUntil,
          status
        };
      })
      .filter((item): item is PromiseItem => Boolean(item));
  }

  private isExpired(validUntil: string | undefined, now: Date): boolean {
    if (!validUntil) {
      return false;
    }
    const date = new Date(`${validUntil}T23:59:59.999Z`);
    return !Number.isNaN(date.getTime()) && date < now;
  }

  private startOfUtcDay(value: Date): Date {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }

  private isSameMonthDay(dateText: string | undefined, now: Date): boolean {
    if (!dateText) {
      return false;
    }
    const date = new Date(`${dateText}T00:00:00.000Z`);
    return date.getUTCMonth() === now.getUTCMonth() && date.getUTCDate() === now.getUTCDate();
  }
}
