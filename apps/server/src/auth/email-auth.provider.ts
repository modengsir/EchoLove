import { Injectable } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { PrismaService } from "../prisma/prisma.service";
import { AuthProvider, LoginInput, RegisterInput } from "./auth-provider.interface";

@Injectable()
export class EmailAuthProvider implements AuthProvider {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: RegisterInput) {
    const email = this.normalizeEmail(input.email);
    const existing = await this.prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      throw new BusinessException(BusinessErrorCode.ValidationFailed, "这个邮箱已经注册过了");
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    return this.prisma.user.create({
      data: {
        email,
        password_hash: passwordHash,
        role: input.role,
        nickname: input.nickname?.trim() || null
      }
    });
  }

  async validateUser(input: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: this.normalizeEmail(input.email) }
    });

    if (!user || user.status !== "active") {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "邮箱或密码不正确", 401);
    }

    const passwordOk = await bcrypt.compare(input.password, user.password_hash);
    if (!passwordOk) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "邮箱或密码不正确", 401);
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { last_active_at: new Date() }
    });

    return user;
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }
}
