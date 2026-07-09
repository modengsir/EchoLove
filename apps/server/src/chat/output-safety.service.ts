import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";

interface SafetyResult {
  content: string;
  blocked: boolean;
  reason?: string;
}

@Injectable()
export class OutputSafetyService {
  private readonly newPromisePatterns = [
    /我(保证|答应|一定会|肯定会)/,
    /(明天|今晚|下周|周末|这个月).{0,12}(陪你|回家|不加班|带你|一定)/,
    /以后.{0,12}(再也不|一定|保证)/
  ];

  private readonly selfExposePatterns = [/作为\s*AI/i, /语言模型/, /我是一个AI/i, /AI助手/];

  constructor(private readonly prisma: PrismaService) {}

  async filter(bindingId: string, content: string): Promise<SafetyResult> {
    const selfExposed = this.selfExposePatterns.some((pattern) => pattern.test(content));
    if (selfExposed) {
      return {
        content: this.replaceSelfExposure(content),
        blocked: true,
        reason: "self_exposure"
      };
    }

    const hasNewPromise = this.newPromisePatterns.some((pattern) => pattern.test(content));
    if (!hasNewPromise) {
      return { content, blocked: false };
    }

    const activePromises = await this.getActivePromises(bindingId);
    const referencesRealPromise = activePromises.some((promise) => content.includes(promise));
    if (referencesRealPromise) {
      return { content, blocked: false };
    }

    return {
      content: "这句话我不替他乱答应。\n---\n真正要兑现的话，留给他当面对你说，也让他自己做到。",
      blocked: true,
      reason: "new_promise"
    };
  }

  async getActivePromises(bindingId: string): Promise<string[]> {
    const profile = await this.prisma.personaProfile.findUnique({
      where: { binding_id: bindingId },
      select: { promises: true }
    });
    return this.parsePromises(profile?.promises);
  }

  private parsePromises(value?: Prisma.JsonValue | null): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    const now = new Date();
    return value
      .map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          return null;
        }
        const record = item as Record<string, unknown>;
        const content = typeof record.content === "string" ? record.content.trim() : "";
        const status = typeof record.status === "string" ? record.status : "active";
        const validUntil = typeof record.valid_until === "string" ? record.valid_until : "";
        if (!content || status !== "active") {
          return null;
        }
        if (validUntil) {
          const end = new Date(`${validUntil}T23:59:59.999Z`);
          if (!Number.isNaN(end.getTime()) && end < now) {
            return null;
          }
        }
        return content;
      })
      .filter((item): item is string => Boolean(item));
  }

  private replaceSelfExposure(content: string): string {
    let result = content;
    for (const pattern of this.selfExposePatterns) {
      result = result.replace(pattern, "他为你做的这个分身");
    }
    return result;
  }
}
