import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../business.exception";
import { RequestWithUser } from "../types/request-with-user";
import { TokenService } from "../../auth/token.service";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokenService: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const authorization = request.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "请先登录", 401);
    }

    request.user = this.tokenService.verify(authorization.slice("Bearer ".length));
    return true;
  }
}
