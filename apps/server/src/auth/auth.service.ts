import { Injectable } from "@nestjs/common";
import { User, UserRole } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { PrismaService } from "../prisma/prisma.service";
import { LoginDto } from "./dto/login.dto";
import { RegisterDto } from "./dto/register.dto";
import { EmailAuthProvider } from "./email-auth.provider";
import { TokenService } from "./token.service";

@Injectable()
export class AuthService {
  constructor(
    private readonly emailAuthProvider: EmailAuthProvider,
    private readonly prisma: PrismaService,
    private readonly tokenService: TokenService
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.emailAuthProvider.register(dto);
    return ok(await this.toAuthResponse(user));
  }

  async login(dto: LoginDto) {
    const user = await this.emailAuthProvider.validateUser(dto);
    return ok(await this.toAuthResponse(user));
  }

  private async toAuthResponse(user: User) {
    const bindingId = await this.findBindingId(user.id, user.role);
    const token = this.tokenService.sign({
      userId: user.id,
      role: user.role,
      bindingId
    });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        nickname: user.nickname,
        avatarUrl: user.avatar_url,
        bindingId
      }
    };
  }

  private async findBindingId(userId: string, role: UserRole): Promise<string | null> {
    if (role === "husband") {
      const binding = await this.prisma.coupleBinding.findUnique({
        where: { husband_id: userId },
        select: { id: true }
      });
      return binding?.id ?? null;
    }

    if (role === "wife") {
      const binding = await this.prisma.coupleBinding.findUnique({
        where: { wife_id: userId },
        select: { id: true }
      });
      return binding?.id ?? null;
    }

    throw new BusinessException(BusinessErrorCode.Forbidden, "未知用户角色", 403);
  }
}
