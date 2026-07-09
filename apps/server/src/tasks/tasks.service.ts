import { Inject, Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import {
  BindingStatus,
  ConversationType,
  EmotionMode,
  MessageSender,
  Prisma,
  PushTaskStatus,
  PushTaskType,
  TargetRole
} from "@prisma/client";
import { LLM_PROVIDER } from "../llm/llm.module";
import { LlmProvider } from "../llm/llm.types";
import { PrismaService } from "../prisma/prisma.service";
import { renderProactiveMessagePrompt } from "../prompts/proactive-message.prompt";

interface PromiseItem {
  content?: string;
  valid_until?: string;
  status?: "active" | "expired";
}

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async dispatchPushTasks() {
    const tasks = await this.prisma.pushTask.findMany({
      where: {
        status: PushTaskStatus.pending,
        scheduled_at: { lte: new Date() }
      },
      orderBy: { scheduled_at: "asc" },
      take: 50
    });

    for (const task of tasks) {
      await this.prisma.pushTask.update({
        where: { id: task.id },
        data: { status: PushTaskStatus.sent, sent_at: new Date() }
      });

      if (task.task_type === PushTaskType.miss_you) {
        const eventId = this.payloadString(task.payload, "eventId");
        if (eventId) {
          await this.prisma.missYouEvent.updateMany({
            where: { id: eventId, binding_id: task.binding_id },
            data: { pushed: true }
          });
        }
      }
    }
  }

  @Cron("0 0 * * *", { timeZone: "Asia/Shanghai" })
  async aggregateYesterdayEmotion() {
    const today = this.dayStart(new Date());
    const yesterday = new Date(today.getTime() - 86400000);
    const bindings = await this.prisma.coupleBinding.findMany({
      where: { status: BindingStatus.active },
      select: { id: true }
    });

    for (const binding of bindings) {
      const messages = await this.prisma.message.findMany({
        where: {
          binding_id: binding.id,
          sender: MessageSender.persona,
          created_at: { gte: yesterday, lt: today },
          emotion_mode: { not: null }
        },
        select: { emotion_mode: true, emotion_intensity: true }
      });
      if (!messages.length) {
        continue;
      }

      const counts = new Map<EmotionMode, number>();
      let intensityTotal = 0;
      for (const message of messages) {
        if (message.emotion_mode) {
          counts.set(message.emotion_mode, (counts.get(message.emotion_mode) || 0) + 1);
        }
        intensityTotal += message.emotion_intensity || 1;
      }

      const dominantMode = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || EmotionMode.chat;
      const avgIntensity = Number((intensityTotal / messages.length).toFixed(2));
      await this.prisma.emotionLog.upsert({
        where: {
          binding_id_log_date: {
            binding_id: binding.id,
            log_date: yesterday
          }
        },
        update: {
          dominant_mode: dominantMode,
          avg_intensity: avgIntensity,
          msg_count: messages.length,
          summary: this.emotionSummary(dominantMode, avgIntensity, messages.length)
        },
        create: {
          binding_id: binding.id,
          log_date: yesterday,
          dominant_mode: dominantMode,
          avg_intensity: avgIntensity,
          msg_count: messages.length,
          summary: this.emotionSummary(dominantMode, avgIntensity, messages.length)
        }
      });
    }
  }

  @Cron("0 8 * * *", { timeZone: "Asia/Shanghai" })
  async morningGreet() {
    await this.createProactiveMessages("morning", PushTaskType.morning_greet);
  }

  @Cron("30 22 * * *", { timeZone: "Asia/Shanghai" })
  async nightGreet() {
    await this.createProactiveMessages("night", PushTaskType.night_greet);
  }

  @Cron("0 12 * * *", { timeZone: "Asia/Shanghai" })
  async feedMemory() {
    const bindings = await this.prisma.coupleBinding.findMany({
      where: { status: BindingStatus.active },
      include: { memory_vault: true }
    });

    for (const binding of bindings) {
      const item = binding.memory_vault
        .sort((a, b) => (a.last_fed_at?.getTime() || 0) - (b.last_fed_at?.getTime() || 0))[0];
      if (!item) {
        continue;
      }

      await this.prisma.memoryVault.update({
        where: { id: item.id },
        data: { last_fed_at: new Date() }
      });
      await this.prisma.pushTask.create({
        data: {
          binding_id: binding.id,
          task_type: PushTaskType.memory_feed,
          target_role: TargetRole.wife,
          payload: {
            message: `今天想起了「${item.title}」`,
            memoryId: item.id
          },
          scheduled_at: new Date(),
          status: PushTaskStatus.pending
        }
      });
    }
  }

  @Cron("0 9 * * *", { timeZone: "Asia/Shanghai" })
  async scanPromiseDue() {
    const profiles = await this.prisma.personaProfile.findMany({
      include: { binding: true }
    });
    const now = Date.now();

    for (const profile of profiles) {
      const promises = this.promiseArray(profile.promises);
      let changed = false;
      for (const promise of promises) {
        if (promise.status !== "expired" && promise.valid_until && new Date(promise.valid_until).getTime() < now) {
          promise.status = "expired";
          changed = true;
          await this.prisma.pushTask.create({
            data: {
              binding_id: profile.binding_id,
              task_type: PushTaskType.promise_due,
              target_role: TargetRole.husband,
              payload: {
                message: `你答应她的「${promise.content}」到期了，兑现了吗？`
              },
              scheduled_at: new Date(),
              status: PushTaskStatus.pending
            }
          });
        }
      }
      if (changed) {
        await this.prisma.personaProfile.update({
          where: { id: profile.id },
          data: { promises: promises as unknown as Prisma.InputJsonValue }
        });
      }
    }
  }

  private async createProactiveMessages(kind: "morning" | "night", taskType: PushTaskType) {
    const day = this.dayStart(new Date());
    const bindings = await this.prisma.coupleBinding.findMany({
      where: { status: BindingStatus.active },
      include: { persona_profile: true }
    });

    for (const binding of bindings) {
      const existing = await this.prisma.pushTask.findFirst({
        where: {
          binding_id: binding.id,
          task_type: taskType,
          scheduled_at: { gte: day }
        }
      });
      if (existing) {
        continue;
      }

      const [diary, emotion] = await Promise.all([
        this.prisma.diaryEntry.findFirst({
          where: { binding_id: binding.id, diary_date: day },
          orderBy: { updated_at: "desc" }
        }),
        this.prisma.emotionLog.findFirst({
          where: { binding_id: binding.id },
          orderBy: { log_date: "desc" }
        })
      ]);

      const content = await this.generateProactiveContent(kind, binding.persona_profile, diary?.translated_content || null, emotion?.summary || null);
      const conversation = await this.getOrCreateConversation(binding.id);
      await this.prisma.message.create({
        data: {
          binding_id: binding.id,
          conversation_id: conversation.id,
          sender: MessageSender.persona,
          content,
          prompt_version: "proactive-message-v1",
          llm_model: process.env.LLM_CHAT_MODEL || "fallback"
        }
      });
      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { last_msg_at: new Date() }
      });
      await this.prisma.pushTask.create({
        data: {
          binding_id: binding.id,
          task_type: taskType,
          target_role: TargetRole.wife,
          payload: { message: content },
          scheduled_at: new Date(),
          status: PushTaskStatus.pending
        }
      });
    }
  }

  private async generateProactiveContent(
    kind: "morning" | "night",
    profile: {
      husband_name: string | null;
      wife_nicknames: unknown;
      speech_style: string | null;
    } | null,
    todayDiary: string | null,
    yesterdayEmotion: string | null
  ) {
    const fallback = kind === "morning" ? "早。今天也别一个人硬撑，我在。" : "晚点睡的话跟我说一声。今天辛苦了，我在。";
    try {
      const prompt = renderProactiveMessagePrompt({
        kind,
        husbandName: profile?.husband_name,
        wifeNicknames: profile?.wife_nicknames,
        speechStyle: profile?.speech_style,
        todayDiary,
        yesterdayEmotion
      });
      const content = await this.llmProvider.complete([{ role: "system", content: prompt }], { timeoutMs: 5000, temperature: 0.5 });
      return content.trim() || fallback;
    } catch {
      return fallback;
    }
  }

  private async getOrCreateConversation(bindingId: string) {
    const existing = await this.prisma.conversation.findFirst({
      where: { binding_id: bindingId, conv_type: ConversationType.chat },
      orderBy: { last_msg_at: "desc" }
    });
    if (existing) {
      return existing;
    }
    return this.prisma.conversation.create({
      data: { binding_id: bindingId, conv_type: ConversationType.chat }
    });
  }

  private emotionSummary(mode: EmotionMode, avgIntensity: number, count: number) {
    const modeText: Record<EmotionMode, string> = {
      chat: "日常",
      angry: "生气",
      insecure: "不安",
      sad: "难过",
      work_doubt: "质疑忙碌"
    };
    return `她昨天主要是${modeText[mode]}情绪，平均强度 ${avgIntensity}/5，共 ${count} 条分身回复。`;
  }

  private dayStart(date: Date) {
    return new Date(`${date.toISOString().slice(0, 10)}T00:00:00.000Z`);
  }

  private promiseArray(value: unknown): PromiseItem[] {
    return Array.isArray(value)
      ? value
          .map((item) => (item && typeof item === "object" && !Array.isArray(item) ? (item as PromiseItem) : null))
          .filter((item): item is PromiseItem => Boolean(item?.content))
      : [];
  }

  private payloadString(payload: unknown, key: string) {
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return "";
    }
    const value = (payload as Record<string, unknown>)[key];
    return typeof value === "string" ? value : "";
  }
}
