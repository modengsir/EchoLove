import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../business.exception";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { RequestWithUser } from "../types/request-with-user";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    if (!requiredRoles?.length) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    if (!request.user || !requiredRoles.includes(request.user.role)) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "没有权限访问这个接口", 403);
    }

    return true;
  }
}
