import { Injectable } from "@nestjs/common";
import { BindingStatus, UserRole } from "@prisma/client";
import { randomBytes } from "crypto";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class BindingService {
  constructor(private readonly prisma: PrismaService) {}

  async createInvite(user: AuthUser) {
    if (user.role !== "husband") {
      throw new BusinessException(BusinessErrorCode.Forbidden, "只有老公端可以创建邀请", 403);
    }

    const existing = await this.prisma.coupleBinding.findUnique({
      where: { husband_id: user.userId },
      include: {
        wife: {
          select: {
            id: true,
            nickname: true
          }
        }
      }
    });

    if (existing?.status === BindingStatus.active) {
      return ok({
        bindingId: existing.id,
        status: existing.status,
        inviteCode: existing.invite_code,
        inviteExpiresAt: existing.invite_expires_at,
        wife: existing.wife
      });
    }

    const inviteCode = await this.generateUniqueInviteCode();
    const inviteExpiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);

    const binding = existing
      ? await this.prisma.coupleBinding.update({
          where: { id: existing.id },
          data: {
            invite_code: inviteCode,
            invite_expires_at: inviteExpiresAt,
            status: BindingStatus.pending,
            wife_id: null,
            bound_at: null
          }
        })
      : await this.prisma.coupleBinding.create({
          data: {
            husband_id: user.userId,
            invite_code: inviteCode,
            invite_expires_at: inviteExpiresAt,
            status: BindingStatus.pending
          }
        });

    return ok({
      bindingId: binding.id,
      status: binding.status,
      inviteCode: binding.invite_code,
      inviteExpiresAt: binding.invite_expires_at
    });
  }

  async join(user: AuthUser, inviteCode: string) {
    if (user.role !== "wife") {
      throw new BusinessException(BusinessErrorCode.Forbidden, "只有老婆端可以接受邀请", 403);
    }

    const wifeBinding = await this.prisma.coupleBinding.findUnique({
      where: { wife_id: user.userId }
    });

    if (wifeBinding && wifeBinding.status !== BindingStatus.dissolved) {
      throw new BusinessException(BusinessErrorCode.ValidationFailed, "你已经绑定过一个分身了");
    }

    const binding = await this.prisma.coupleBinding.findUnique({
      where: { invite_code: inviteCode.trim().toUpperCase() },
      include: {
        husband: {
          select: {
            id: true,
            nickname: true
          }
        }
      }
    });

    if (!binding || binding.status !== BindingStatus.pending || binding.invite_expires_at < new Date()) {
      throw new BusinessException(BusinessErrorCode.NotFound, "邀请码不存在或已过期", 404);
    }

    const activeBinding = await this.prisma.coupleBinding.update({
      where: { id: binding.id },
      data: {
        wife_id: user.userId,
        status: BindingStatus.active,
        bound_at: new Date()
      }
    });

    return ok({
      bindingId: activeBinding.id,
      status: activeBinding.status,
      husband: binding.husband
    });
  }

  async status(user: AuthUser) {
    if (user.role === UserRole.husband) {
      const binding = await this.prisma.coupleBinding.findUnique({
        where: { husband_id: user.userId },
        include: {
          wife: {
            select: {
              id: true,
              nickname: true,
              avatar_url: true
            }
          }
        }
      });

      if (!binding) {
        return this.emptyStatus();
      }

      return ok({
        bindingId: binding.id,
        status: binding.status,
        isBound: binding.status === BindingStatus.active,
        inviteCode: binding.invite_code,
        inviteExpiresAt: binding.invite_expires_at,
        partner: binding.wife
      });
    }

    const binding = await this.prisma.coupleBinding.findUnique({
      where: { wife_id: user.userId },
      include: {
        husband: {
          select: {
            id: true,
            nickname: true,
            avatar_url: true
          }
        }
      }
    });

    if (!binding) {
      return this.emptyStatus();
    }

    return ok({
      bindingId: binding.id,
      status: binding.status,
      isBound: binding.status === BindingStatus.active,
      inviteCode: null,
      inviteExpiresAt: null,
      partner: binding.husband
    });
  }

  private emptyStatus() {
    return ok({
      bindingId: null,
      status: "none",
      isBound: false,
      inviteCode: null,
      inviteExpiresAt: null,
      partner: null
    });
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
