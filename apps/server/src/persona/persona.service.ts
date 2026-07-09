import { Injectable } from "@nestjs/common";
import { BindingStatus, FactSource, FactType, Prisma, UploadedBy } from "@prisma/client";
import { randomBytes } from "crypto";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";
import { SaveQuestionnaireDto } from "./dto/save-questionnaire.dto";

interface PromiseAnswer {
  content: string;
  valid_until?: string;
  status?: "active" | "expired";
}

@Injectable()
export class PersonaService {
  constructor(private readonly prisma: PrismaService) {}

  async getQuestionnaire(user: AuthUser) {
    const binding = await this.findHusbandBinding(user.userId);
    if (!binding) {
      return ok({
        answers: {},
        completeness: 0,
        inviteCode: null,
        inviteExpiresAt: null
      });
    }

    const [profile, facts, memories, vault] = await Promise.all([
      this.prisma.personaProfile.findUnique({ where: { binding_id: binding.id } }),
      this.prisma.personaFact.findMany({
        where: { binding_id: binding.id, source: FactSource.husband, is_active: true }
      }),
      this.prisma.memory.findMany({
        where: { binding_id: binding.id, is_active: true },
        orderBy: [{ importance: "desc" }, { created_at: "desc" }],
        take: 5
      }),
      this.prisma.memoryVault.findMany({
        where: { binding_id: binding.id, uploaded_by: UploadedBy.husband },
        orderBy: { created_at: "asc" }
      })
    ]);

    return ok({
      answers: this.toAnswers(profile, facts, memories, vault),
      completeness: profile?.completeness || 0,
      inviteCode: binding.invite_code,
      inviteExpiresAt: binding.invite_expires_at
    });
  }

  async saveQuestionnaire(user: AuthUser, dto: SaveQuestionnaireDto) {
    const binding = await this.getOrCreateHusbandBinding(user.userId);
    const answers = dto.answers || {};
    const completeness = this.computeCompleteness(answers);
    const husbandName = this.stringValue(answers.husband_name) || (await this.getUserNickname(user.userId)) || "他";
    const promises = this.promiseArray(answers.promises) as unknown as Prisma.InputJsonValue;

    await this.prisma.personaProfile.upsert({
      where: { binding_id: binding.id },
      update: {
        husband_name: husbandName,
        years_together: this.numberValue(answers.years_together),
        personality_type: this.stringValue(answers.personality_type),
        speech_style: this.stringValue(answers.speech_style),
        catchphrases: this.stringArray(answers.catchphrases),
        wife_nicknames: this.stringArray(answers.wife_nicknames),
        husband_nickname: this.stringValue(answers.husband_nickname),
        forbidden_phrases: this.stringArray(answers.forbidden_phrases),
        coaxing_style: this.stringValue(answers.coaxing_style),
        emoji_style: this.stringValue(answers.emoji_style),
        job_description: this.stringValue(answers.job_description),
        work_schedule: this.stringValue(answers.work_schedule),
        motivation_quote: this.stringValue(answers.motivation_quote),
        promises,
        forbidden_topics: this.stringArray(answers.forbidden_topics),
        opening_letter: this.stringValue(answers.opening_letter),
        opening_letter_read: false,
        completeness
      },
      create: {
        binding_id: binding.id,
        husband_name: husbandName,
        years_together: this.numberValue(answers.years_together),
        personality_type: this.stringValue(answers.personality_type),
        speech_style: this.stringValue(answers.speech_style),
        catchphrases: this.stringArray(answers.catchphrases),
        wife_nicknames: this.stringArray(answers.wife_nicknames),
        husband_nickname: this.stringValue(answers.husband_nickname),
        forbidden_phrases: this.stringArray(answers.forbidden_phrases),
        coaxing_style: this.stringValue(answers.coaxing_style),
        emoji_style: this.stringValue(answers.emoji_style),
        job_description: this.stringValue(answers.job_description),
        work_schedule: this.stringValue(answers.work_schedule),
        motivation_quote: this.stringValue(answers.motivation_quote),
        promises,
        forbidden_topics: this.stringArray(answers.forbidden_topics),
        opening_letter: this.stringValue(answers.opening_letter),
        opening_letter_read: false,
        completeness
      }
    });

    await this.saveFacts(binding.id, answers);
    await this.saveInitialMemory(binding.id, answers);
    await this.saveVault(binding.id, answers);

    return ok({
      saved: true,
      completed: dto.completed === true,
      completeness,
      inviteCode: binding.invite_code,
      inviteExpiresAt: binding.invite_expires_at
    });
  }

  async getInviteLetter(inviteCode: string) {
    const binding = await this.prisma.coupleBinding.findUnique({
      where: { invite_code: inviteCode.trim().toUpperCase() },
      include: {
        persona_profile: true,
        husband: {
          select: {
            nickname: true
          }
        }
      }
    });

    if (!binding || binding.invite_expires_at < new Date()) {
      return ok({
        valid: false,
        inviteCode: inviteCode.trim().toUpperCase(),
        husbandName: "",
        openingLetter: "",
        status: "expired"
      });
    }

    const husbandName = binding.persona_profile?.husband_name || binding.husband.nickname || "他";
    return ok({
      valid: true,
      inviteCode: binding.invite_code,
      husbandName,
      openingLetter:
        binding.persona_profile?.opening_letter ||
        `${husbandName}给你准备了一份还没写完的心意。等他补完问卷，这里会变成第一封给你的信。`,
      status: binding.status
    });
  }

  private async saveFacts(bindingId: string, answers: Record<string, unknown>) {
    await this.prisma.personaFact.deleteMany({
      where: { binding_id: bindingId, source: FactSource.husband }
    });

    const facts: Prisma.PersonaFactCreateManyInput[] = [
      ...this.stringArray(answers.her_like).map((content) => ({
        binding_id: bindingId,
        fact_type: FactType.her_like,
        content,
        source: FactSource.husband
      })),
      ...this.stringArray(answers.her_dislike).map((content) => ({
        binding_id: bindingId,
        fact_type: FactType.her_dislike,
        content,
        source: FactSource.husband
      })),
      ...this.anniversaryFacts(bindingId, answers.anniversary),
      ...this.optionalFact(bindingId, FactType.kid, this.stringValue(answers.kid)),
      ...this.optionalFact(bindingId, FactType.sweet_memory, this.stringValue(answers.together_story)),
      ...this.optionalFact(bindingId, FactType.sweet_memory, this.stringValue(answers.sweetest_moment)),
      ...this.optionalFact(bindingId, FactType.other, this.stringValue(answers.private_joke)),
      ...this.optionalFact(bindingId, FactType.other, this.stringValue(answers.remembered_contribution))
    ];

    if (facts.length) {
      await this.prisma.personaFact.createMany({ data: facts });
    }
  }

  private async saveInitialMemory(bindingId: string, answers: Record<string, unknown>) {
    const recentWorry = this.stringValue(answers.recent_worry);
    if (!recentWorry) {
      return;
    }

    const existing = await this.prisma.memory.findFirst({
      where: { binding_id: bindingId, content: recentWorry }
    });
    if (existing) {
      return;
    }

    await this.prisma.memory.create({
      data: {
        binding_id: bindingId,
        mem_type: "emotion",
        content: recentWorry,
        importance: 5
      }
    });
  }

  private async saveVault(bindingId: string, answers: Record<string, unknown>) {
    const entries = [
      ["怎么在一起的", this.stringValue(answers.together_story)],
      ["最甜的一个瞬间", this.stringValue(answers.sweetest_moment)],
      ["只有你们懂的梗", this.stringValue(answers.private_joke)],
      ["她为这个家做过的事", this.stringValue(answers.remembered_contribution)]
    ].filter((entry): entry is [string, string] => Boolean(entry[1]));

    for (const [title, content] of entries) {
      const existing = await this.prisma.memoryVault.findFirst({
        where: { binding_id: bindingId, title, uploaded_by: UploadedBy.husband }
      });
      if (existing) {
        await this.prisma.memoryVault.update({
          where: { id: existing.id },
          data: { content }
        });
      } else {
        await this.prisma.memoryVault.create({
          data: {
            binding_id: bindingId,
            title,
            content,
            photos: [],
            uploaded_by: UploadedBy.husband
          }
        });
      }
    }
  }

  private toAnswers(profile: any, facts: any[], memories: any[], vault: any[]) {
    const answers: Record<string, unknown> = {
      husband_name: profile?.husband_name || "",
      years_together: profile?.years_together || "",
      personality_type: profile?.personality_type || "",
      speech_style: profile?.speech_style || "",
      catchphrases: profile?.catchphrases || [],
      wife_nicknames: profile?.wife_nicknames || [],
      husband_nickname: profile?.husband_nickname || "",
      forbidden_phrases: profile?.forbidden_phrases || [],
      coaxing_style: profile?.coaxing_style || "",
      emoji_style: profile?.emoji_style || "",
      job_description: profile?.job_description || "",
      work_schedule: profile?.work_schedule || "",
      motivation_quote: profile?.motivation_quote || "",
      promises: profile?.promises || [],
      forbidden_topics: profile?.forbidden_topics || [],
      opening_letter: profile?.opening_letter || ""
    };

    answers.her_like = facts.filter((fact) => fact.fact_type === FactType.her_like).map((fact) => fact.content);
    answers.her_dislike = facts.filter((fact) => fact.fact_type === FactType.her_dislike).map((fact) => fact.content);
    answers.kid = facts.find((fact) => fact.fact_type === FactType.kid)?.content || "";
    answers.recent_worry = memories[0]?.content || "";
    answers.anniversary = facts
      .filter((fact) => fact.fact_type === FactType.anniversary)
      .map((fact) => ({
        label: fact.content.split("：")[0] || "纪念日",
        date: fact.fact_date ? fact.fact_date.toISOString().slice(0, 10) : ""
      }));
    answers.together_story = vault.find((item) => item.title === "怎么在一起的")?.content || "";
    answers.sweetest_moment = vault.find((item) => item.title === "最甜的一个瞬间")?.content || "";
    answers.private_joke = vault.find((item) => item.title === "只有你们懂的梗")?.content || "";
    answers.remembered_contribution = vault.find((item) => item.title === "她为这个家做过的事")?.content || "";
    return answers;
  }

  private async getOrCreateHusbandBinding(husbandId: string) {
    const existing = await this.findHusbandBinding(husbandId);
    if (existing) {
      return existing;
    }
    return this.prisma.coupleBinding.create({
      data: {
        husband_id: husbandId,
        invite_code: await this.generateUniqueInviteCode(),
        invite_expires_at: new Date(Date.now() + 72 * 60 * 60 * 1000),
        status: BindingStatus.pending
      }
    });
  }

  private findHusbandBinding(husbandId: string) {
    return this.prisma.coupleBinding.findUnique({ where: { husband_id: husbandId } });
  }

  private async getUserNickname(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { nickname: true }
    });
    return user?.nickname || null;
  }

  private computeCompleteness(answers: Record<string, unknown>) {
    const required = [
      "personality_type",
      "speech_style",
      "catchphrases",
      "wife_nicknames",
      "forbidden_phrases",
      "coaxing_style",
      "emoji_style",
      "job_description",
      "work_schedule",
      "motivation_quote",
      "promises",
      "forbidden_topics",
      "her_dislike",
      "her_like",
      "anniversary",
      "recent_worry",
      "together_story",
      "sweetest_moment",
      "remembered_contribution",
      "opening_letter"
    ];
    const filled = required.filter((key) => {
      const value = answers[key];
      if (Array.isArray(value)) {
        return value.length > 0;
      }
      return Boolean(this.stringValue(value));
    }).length;
    return Math.min(100, Math.round((filled / required.length) * 100));
  }

  private optionalFact(bindingId: string, factType: FactType, content?: string | null): Prisma.PersonaFactCreateManyInput[] {
    return content
      ? [
          {
            binding_id: bindingId,
            fact_type: factType,
            content,
            source: FactSource.husband
          }
        ]
      : [];
  }

  private anniversaryFacts(bindingId: string, value: unknown): Prisma.PersonaFactCreateManyInput[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .map((item): Prisma.PersonaFactCreateManyInput | null => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return null;
        }
        const record = item as Record<string, unknown>;
        const label = this.stringValue(record.label) || "纪念日";
        const date = this.stringValue(record.date);
        if (!date) {
          return null;
        }
        return {
          binding_id: bindingId,
          fact_type: FactType.anniversary,
          content: `${label}：${date}`,
          fact_date: new Date(`${date}T00:00:00.000Z`),
          recurring: true,
          source: FactSource.husband
        };
      })
      .filter((item): item is Prisma.PersonaFactCreateManyInput => Boolean(item));
  }

  private stringValue(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
  }

  private numberValue(value: unknown): number | null {
    if (typeof value === "number" && Number.isFinite(value)) {
      return Math.round(value);
    }
    if (typeof value === "string" && value.trim()) {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? Math.round(parsed) : null;
    }
    return null;
  }

  private stringArray(value: unknown): string[] {
    if (Array.isArray(value)) {
      return value.map((item) => (typeof item === "string" ? item.trim() : "")).filter(Boolean);
    }
    const single = this.stringValue(value);
    return single ? [single] : [];
  }

  private promiseArray(value: unknown): PromiseAnswer[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value
      .map((item): PromiseAnswer | null => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return null;
        }
        const record = item as Record<string, unknown>;
        const content = this.stringValue(record.content);
        if (!content) {
          return null;
        }
        return {
          content,
          valid_until: this.stringValue(record.valid_until),
          status: "active"
        };
      })
      .filter((item): item is PromiseAnswer => Boolean(item));
  }

  private async generateUniqueInviteCode(): Promise<string> {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (let attempts = 0; attempts < 10; attempts += 1) {
      const inviteCode = Array.from(randomBytes(8))
        .map((byte) => alphabet[byte % alphabet.length])
        .join("");
      const existing = await this.prisma.coupleBinding.findUnique({
        where: { invite_code: inviteCode },
        select: { id: true }
      });
      if (!existing) {
        return inviteCode;
      }
    }
    throw new BusinessException(BusinessErrorCode.InternalError, "邀请码生成失败，请稍后再试", 500);
  }
}
