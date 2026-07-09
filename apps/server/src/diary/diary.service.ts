import { Inject, Injectable } from "@nestjs/common";
import {
  BindingStatus,
  DiaryTranslateStatus,
  PushTaskStatus,
  PushTaskType,
  TargetRole,
  UserRole,
  WifeReaction
} from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { LLM_PROVIDER } from "../llm/llm.module";
import { LlmProvider } from "../llm/llm.types";
import { PrismaService } from "../prisma/prisma.service";
import { renderDiaryTranslatePrompt } from "../prompts/diary-translate.prompt";
import { CreateDiaryDto } from "./dto/create-diary.dto";
import { ReactDiaryDto } from "./dto/react-diary.dto";

@Injectable()
export class DiaryService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider
  ) {}

  async createOrUpdate(user: AuthUser, dto: CreateDiaryDto) {
    const binding = await this.getBinding(user);
    const diaryDate = this.toDiaryDate(dto.diaryDate);
    const workTags = this.cleanTags(dto.workTags);
    const rawContent = dto.rawContent.trim();
    const overtimeHours = dto.overtimeHours ?? 0;

    const entry = await this.prisma.diaryEntry.upsert({
      where: {
        binding_id_diary_date: {
          binding_id: binding.id,
          diary_date: diaryDate
        }
      },
      update: {
        work_tags: workTags,
        raw_content: rawContent,
        overtime_hours: overtimeHours,
        translate_status: DiaryTranslateStatus.pending,
        translated_content: null
      },
      create: {
        binding_id: binding.id,
        work_tags: workTags,
        raw_content: rawContent,
        overtime_hours: overtimeHours,
        diary_date: diaryDate,
        translate_status: DiaryTranslateStatus.pending
      }
    });

    void this.translateDiary(entry.id);
    return ok({ entry: this.serializeDiary(entry), queued: true });
  }

  async timeline(user: AuthUser, take = 20) {
    const binding = await this.getBinding(user);
    const entries = await this.prisma.diaryEntry.findMany({
      where: { binding_id: binding.id },
      orderBy: { diary_date: "desc" },
      take: Math.min(60, Math.max(1, take))
    });

    if (user.role === UserRole.wife && entries.length) {
      await this.prisma.diaryEntry.updateMany({
        where: { binding_id: binding.id, id: { in: entries.map((entry) => entry.id) } },
        data: { wife_read: true }
      });
    }

    const aggregate = await this.prisma.diaryEntry.aggregate({
      where: { binding_id: binding.id },
      _count: { id: true },
      _sum: { overtime_hours: true }
    });

    return ok({
      items: entries.map((entry) => this.serializeDiary(entry)),
      stats: {
        totalDays: aggregate._count.id,
        totalOvertimeHours: Number((aggregate._sum.overtime_hours || 0).toFixed(1))
      }
    });
  }

  async react(user: AuthUser, diaryId: string, dto: ReactDiaryDto) {
    const binding = await this.getBinding(user);
    const entry = await this.prisma.diaryEntry.findFirst({
      where: { id: diaryId, binding_id: binding.id }
    });
    if (!entry) {
      throw new BusinessException(BusinessErrorCode.NotFound, "日记不存在", 404);
    }

    const updated = await this.prisma.diaryEntry.update({
      where: { id: entry.id },
      data: { wife_reaction: dto.reaction as WifeReaction, wife_read: true }
    });

    await this.prisma.pushTask.create({
      data: {
        binding_id: binding.id,
        task_type: PushTaskType.husband_reminder,
        target_role: TargetRole.husband,
        payload: {
          message: "她看到了你的努力",
          diaryId: entry.id,
          reaction: dto.reaction
        },
        scheduled_at: new Date(),
        status: PushTaskStatus.pending
      }
    });

    return ok({ entry: this.serializeDiary(updated) });
  }

  private async translateDiary(entryId: string) {
    const entry = await this.prisma.diaryEntry.findUnique({
      where: { id: entryId },
      include: { binding: { include: { persona_profile: true } } }
    });
    if (!entry) {
      return;
    }

    const profile = entry.binding.persona_profile;
    const prompt = renderDiaryTranslatePrompt({
      husbandName: profile?.husband_name,
      speechStyle: profile?.speech_style,
      catchphrases: profile?.catchphrases,
      coaxingStyle: profile?.coaxing_style,
      rawContent: entry.raw_content,
      workTags: this.cleanTags(entry.work_tags),
      overtimeHours: entry.overtime_hours
    });

    try {
      const translated = await this.llmProvider.complete(
        [
          { role: "system", content: prompt },
          { role: "user", content: entry.raw_content }
        ],
        { timeoutMs: 8000, temperature: 0.5 }
      );
      await this.prisma.diaryEntry.update({
        where: { id: entry.id },
        data: {
          translated_content: translated.trim() || this.fallbackTranslation(entry.raw_content),
          translate_status: DiaryTranslateStatus.completed
        }
      });
    } catch (error) {
      console.warn("diary_translate_failed", error instanceof Error ? error.message : error);
      await this.prisma.diaryEntry.update({
        where: { id: entry.id },
        data: {
          translated_content: this.fallbackTranslation(entry.raw_content),
          translate_status: DiaryTranslateStatus.failed
        }
      });
    }
  }

  private async getBinding(user: AuthUser) {
    const binding =
      user.role === UserRole.husband
        ? await this.prisma.coupleBinding.findUnique({ where: { husband_id: user.userId } })
        : await this.prisma.coupleBinding.findUnique({ where: { wife_id: user.userId } });

    if (!binding || (user.role === UserRole.wife && binding.status !== BindingStatus.active)) {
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
    wife_read: boolean;
    wife_reaction: WifeReaction | null;
    diary_date: Date;
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      id: entry.id,
      workTags: this.cleanTags(entry.work_tags),
      rawContent: entry.raw_content,
      overtimeHours: entry.overtime_hours,
      translatedContent: entry.translated_content,
      translateStatus: entry.translate_status,
      wifeRead: entry.wife_read,
      wifeReaction: entry.wife_reaction,
      diaryDate: entry.diary_date,
      createdAt: entry.created_at,
      updatedAt: entry.updated_at
    };
  }

  private toDiaryDate(date?: string) {
    const normalized = date || new Date().toISOString().slice(0, 10);
    return new Date(`${normalized.slice(0, 10)}T00:00:00.000Z`);
  }

  private cleanTags(value: unknown): string[] {
    return Array.isArray(value) ? value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean).slice(0, 8) : [];
  }

  private fallbackTranslation(rawContent: string) {
    return `今天把一件难啃的事往前推了一步：${rawContent.slice(0, 80)}。有点累，但想到这是为了把咱们以后过得更踏实，我就还能再撑一会儿。`;
  }
}
