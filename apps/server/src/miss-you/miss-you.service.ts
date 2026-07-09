import { Injectable } from "@nestjs/common";
import { BindingStatus, PushTaskStatus, PushTaskType, TargetRole } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";
import { CreateMissYouDto } from "./dto/create-miss-you.dto";

@Injectable()
export class MissYouService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthUser, dto: CreateMissYouDto) {
    const binding = await this.getHusbandBinding(user.userId);
    const since = new Date(Date.now() - 60 * 60 * 1000);
    const recent = await this.prisma.missYouEvent.findFirst({
      where: { binding_id: binding.id, created_at: { gt: since } },
      orderBy: { created_at: "desc" }
    });
    if (recent) {
      throw new BusinessException(BusinessErrorCode.ValidationFailed, "想你了每小时最多发送一次", 422);
    }

    const event = await this.prisma.missYouEvent.create({
      data: {
        binding_id: binding.id,
        context_note: dto.contextNote?.trim() || null
      }
    });

    await this.prisma.pushTask.create({
      data: {
        binding_id: binding.id,
        task_type: PushTaskType.miss_you,
        target_role: TargetRole.wife,
        payload: {
          message: dto.contextNote?.trim() ? `他想你了：${dto.contextNote.trim()}` : "他刚刚想你了",
          eventId: event.id
        },
        scheduled_at: new Date(),
        status: PushTaskStatus.pending
      }
    });

    return ok({ event: this.serialize(event) });
  }

  async latest(user: AuthUser) {
    const binding = await this.getWifeBinding(user.userId);
    const latest = await this.prisma.missYouEvent.findFirst({
      where: { binding_id: binding.id },
      orderBy: { created_at: "desc" }
    });
    if (!latest) {
      return ok({ event: null });
    }

    const updated = latest.wife_read
      ? latest
      : await this.prisma.missYouEvent.update({
          where: { id: latest.id },
          data: { wife_read: true }
        });

    return ok({ event: this.serialize(updated) });
  }

  private async getHusbandBinding(husbandId: string) {
    const binding = await this.prisma.coupleBinding.findUnique({ where: { husband_id: husbandId } });
    if (!binding || binding.status !== BindingStatus.active) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "请先完成夫妻绑定", 403);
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

  private serialize(event: { id: string; context_note: string | null; pushed: boolean; wife_read: boolean; created_at: Date }) {
    return {
      id: event.id,
      contextNote: event.context_note,
      pushed: event.pushed,
      wifeRead: event.wife_read,
      createdAt: event.created_at
    };
  }
}
