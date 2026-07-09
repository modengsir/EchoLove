import { Injectable } from "@nestjs/common";
import { EmotionMode, MessageSender } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(password: string) {
    if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "管理员密码错误", 401);
    }

    const [users, bindings, messages, feedbacks, angryMessages] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.coupleBinding.count(),
      this.prisma.message.count(),
      this.prisma.message.findMany({
        where: { feedback: -1 },
        orderBy: { created_at: "desc" },
        take: 50,
        select: {
          id: true,
          binding_id: true,
          feedback_reason: true,
          emotion_mode: true,
          created_at: true,
          content: true
        }
      }),
      this.prisma.message.findMany({
        where: { sender: MessageSender.persona, emotion_mode: EmotionMode.angry },
        orderBy: { created_at: "asc" },
        select: {
          conversation_id: true,
          binding_id: true,
          emotion_intensity: true,
          created_at: true
        }
      })
    ]);

    const modeGroups = await this.prisma.message.groupBy({
      by: ["emotion_mode"],
      where: { emotion_mode: { not: null } },
      _count: { id: true }
    });

    return ok({
      totals: {
        users,
        bindings,
        messages
      },
      emotionDistribution: modeGroups.map((item) => ({
        mode: item.emotion_mode,
        count: item._count.id
      })),
      negativeFeedback: feedbacks.map((item) => ({
        id: item.id,
        bindingId: item.binding_id,
        reason: item.feedback_reason,
        emotionMode: item.emotion_mode,
        contentPreview: item.content.slice(0, 80),
        createdAt: item.created_at
      })),
      angryComfort: this.angryComfort(angryMessages)
    });
  }

  private angryComfort(
    messages: Array<{
      conversation_id: string;
      binding_id: string;
      emotion_intensity: number | null;
      created_at: Date;
    }>
  ) {
    const groups = new Map<string, typeof messages>();
    for (const message of messages) {
      const key = `${message.binding_id}:${message.conversation_id}`;
      groups.set(key, [...(groups.get(key) || []), message]);
    }

    const sessions = [...groups.values()]
      .filter((items) => items.length >= 2)
      .map((items) => {
        const first = items[0].emotion_intensity || 1;
        const last = items[items.length - 1].emotion_intensity || first;
        return { first, last, improved: last < first };
      });

    const improved = sessions.filter((item) => item.improved).length;
    return {
      sessions: sessions.length,
      improved,
      successRate: sessions.length ? Number(((improved / sessions.length) * 100).toFixed(1)) : 0,
      samples: sessions.slice(-20)
    };
  }
}
