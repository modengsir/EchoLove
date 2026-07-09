import { Injectable } from "@nestjs/common";
import { BindingStatus, DiaryTranslateStatus, PushTaskStatus, UserRole } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

interface PromiseItem {
  content?: string;
  valid_until?: string;
  status?: "active" | "expired";
}

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async husband(user: AuthUser) {
    const binding = await this.getHusbandBinding(user.userId);
    const [profile, latestEmotion, todayDiary, tasks, diaryStats] = await Promise.all([
      this.prisma.personaProfile.findUnique({ where: { binding_id: binding.id } }),
      this.prisma.emotionLog.findFirst({
        where: { binding_id: binding.id },
        orderBy: { log_date: "desc" }
      }),
      this.prisma.diaryEntry.findFirst({
        where: { binding_id: binding.id, diary_date: this.todayDate() },
        orderBy: { updated_at: "desc" }
      }),
      this.prisma.pushTask.findMany({
        where: { binding_id: binding.id, target_role: "husband", status: { not: PushTaskStatus.canceled } },
        orderBy: { created_at: "desc" },
        take: 8
      }),
      this.prisma.diaryEntry.aggregate({
        where: { binding_id: binding.id },
        _count: { id: true },
        _sum: { overtime_hours: true }
      })
    ]);

    return ok({
      bindingStatus: binding.status,
      personaCompleteness: profile?.completeness || 0,
      todayEmotion: latestEmotion
        ? {
            logDate: latestEmotion.log_date,
            dominantMode: latestEmotion.dominant_mode,
            avgIntensity: latestEmotion.avg_intensity,
            summary: latestEmotion.summary
          }
        : null,
      todayDiary: todayDiary ? this.serializeDiary(todayDiary) : null,
      diaryStats: {
        totalDays: diaryStats._count.id,
        totalOvertimeHours: Number((diaryStats._sum.overtime_hours || 0).toFixed(1))
      },
      promiseReminders: this.promiseReminders(profile?.promises),
      notifications: tasks.map((task) => ({
        id: task.id,
        taskType: task.task_type,
        message: this.payloadMessage(task.payload),
        status: task.status,
        createdAt: task.created_at
      }))
    });
  }

  async wife(user: AuthUser) {
    const binding = await this.getWifeBinding(user.userId);
    const [latestMissYou, todayDiary, memoryFeed, diaryStats, tasks] = await Promise.all([
      this.prisma.missYouEvent.findFirst({
        where: { binding_id: binding.id },
        orderBy: { created_at: "desc" }
      }),
      this.prisma.diaryEntry.findFirst({
        where: { binding_id: binding.id, diary_date: this.todayDate() },
        orderBy: { updated_at: "desc" }
      }),
      this.prisma.memoryVault.findFirst({
        where: { binding_id: binding.id },
        orderBy: [{ last_fed_at: "asc" }, { created_at: "desc" }]
      }),
      this.prisma.diaryEntry.aggregate({
        where: { binding_id: binding.id },
        _count: { id: true },
        _sum: { overtime_hours: true }
      }),
      this.prisma.pushTask.findMany({
        where: { binding_id: binding.id, target_role: "wife", status: { not: PushTaskStatus.canceled } },
        orderBy: { created_at: "desc" },
        take: 8
      })
    ]);

    return ok({
      greeting: "他还在忙，但我在",
      latestMissYou: latestMissYou
        ? {
            id: latestMissYou.id,
            contextNote: latestMissYou.context_note,
            wifeRead: latestMissYou.wife_read,
            createdAt: latestMissYou.created_at
          }
        : null,
      todayDiary: todayDiary ? this.serializeDiary(todayDiary) : null,
      memoryFeed: memoryFeed
        ? {
            id: memoryFeed.id,
            title: memoryFeed.title,
            content: memoryFeed.content,
            photos: Array.isArray(memoryFeed.photos) ? memoryFeed.photos : []
          }
        : null,
      diaryStats: {
        totalDays: diaryStats._count.id,
        totalOvertimeHours: Number((diaryStats._sum.overtime_hours || 0).toFixed(1))
      },
      notifications: tasks.map((task) => ({
        id: task.id,
        taskType: task.task_type,
        message: this.payloadMessage(task.payload),
        status: task.status,
        createdAt: task.created_at
      }))
    });
  }

  private async getHusbandBinding(husbandId: string) {
    const binding = await this.prisma.coupleBinding.findUnique({ where: { husband_id: husbandId } });
    if (!binding) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "请先创建绑定关系", 403);
    }
    return binding;
  }

  private async getWifeBinding(wifeId: string) {
    const binding = await this.prisma.coupleBinding.findUnique({ where: { wife_id: wifeId } });
    if (!binding || binding.status !== BindingStatus.active) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "请先完成夫妻绑定", 403);
    }
    return binding;
  }

  private serializeDiary(entry: {
    id: string;
    work_tags: unknown;
    raw_content: string;
    overtime_hours: number;
    translated_content: string | null;
    translate_status: DiaryTranslateStatus;
    wife_reaction: string | null;
    diary_date: Date;
  }) {
    return {
      id: entry.id,
      workTags: Array.isArray(entry.work_tags) ? entry.work_tags : [],
      rawContent: entry.raw_content,
      overtimeHours: entry.overtime_hours,
      translatedContent: entry.translated_content,
      translateStatus: entry.translate_status,
      wifeReaction: entry.wife_reaction,
      diaryDate: entry.diary_date
    };
  }

  private promiseReminders(value: unknown) {
    const promises = Array.isArray(value) ? (value as PromiseItem[]) : [];
    const now = Date.now();
    const soon = now + 3 * 86400000;
    return promises
      .filter((item) => item && item.content && item.status !== "expired")
      .map((item) => ({
        content: item.content || "",
        validUntil: item.valid_until || "",
        dueSoon: item.valid_until ? new Date(item.valid_until).getTime() <= soon : false,
        expired: item.valid_until ? new Date(item.valid_until).getTime() < now : false
      }))
      .filter((item) => item.dueSoon || item.expired)
      .slice(0, 5);
  }

  private payloadMessage(payload: unknown) {
    if (payload && typeof payload === "object" && !Array.isArray(payload)) {
      const message = (payload as Record<string, unknown>).message;
      return typeof message === "string" ? message : "";
    }
    return "";
  }

  private todayDate() {
    return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  }
}
