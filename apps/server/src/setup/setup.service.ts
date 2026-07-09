import { Injectable } from "@nestjs/common";
import { Prisma, User, UserRole } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { AuthService } from "../auth/auth.service";
import { BusinessException } from "../common/business.exception";
import { PrismaService } from "../prisma/prisma.service";
import { SetupCompleteDto } from "./dto/setup-complete.dto";
import { TestLlmDto } from "./dto/test-llm.dto";

@Injectable()
export class SetupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService
  ) {}

  async status() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const users = await this.prisma.user.count();
      const setting = await this.prisma.systemSetting.findUnique({ where: { key: "llm" } });
      return ok({
        dbConnected: true,
        needsSetup: users === 0,
        userCount: users,
        llmConfigured: Boolean(setting)
      });
    } catch (error) {
      return ok({
        dbConnected: false,
        needsSetup: true,
        userCount: 0,
        llmConfigured: false,
        error: error instanceof Error ? error.message : "database error"
      });
    }
  }

  async testLlm(dto: TestLlmDto) {
    const response = await fetch(`${dto.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(dto.apiKey ? { Authorization: `Bearer ${dto.apiKey}` } : {})
      },
      body: JSON.stringify({
        model: dto.chatModel,
        messages: [{ role: "user", content: "ping" }],
        max_tokens: 8,
        stream: false
      })
    });

    if (!response.ok) {
      throw new BusinessException(BusinessErrorCode.ValidationFailed, `LLM 测试失败：HTTP ${response.status}`, 422);
    }

    return ok({ ok: true });
  }

  async complete(dto: SetupCompleteDto) {
    const users = await this.prisma.user.count();
    if (users > 0) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "安装向导已完成，不能重复初始化", 403);
    }

    await this.prisma.systemSetting.upsert({
      where: { key: "llm" },
      update: { value: this.toLlmSetting(dto) },
      create: { key: "llm", value: this.toLlmSetting(dto) }
    });

    return this.authService.register({
      email: dto.email,
      password: dto.password,
      nickname: dto.nickname,
      role: dto.role || UserRole.husband
    });
  }

  private toLlmSetting(dto: SetupCompleteDto): Prisma.InputJsonValue {
    return {
      provider: dto.provider,
      baseUrl: dto.baseUrl,
      apiKey: dto.apiKey || "",
      chatModel: dto.chatModel,
      embeddingModel: dto.embeddingModel
    };
  }
}
