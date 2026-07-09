import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { BindingService } from "./binding.service";
import { JoinBindingDto } from "./dto/join-binding.dto";

@Controller("binding")
@UseGuards(JwtAuthGuard, RolesGuard)
export class BindingController {
  constructor(private readonly bindingService: BindingService) {}

  @Post("create")
  @Roles(UserRole.husband)
  create(@CurrentUser() user: AuthUser) {
    return this.bindingService.createInvite(user);
  }

  @Post("join")
  @Roles(UserRole.wife)
  join(@CurrentUser() user: AuthUser, @Body() dto: JoinBindingDto) {
    return this.bindingService.join(user, dto.inviteCode);
  }

  @Get("status")
  status(@CurrentUser() user: AuthUser) {
    return this.bindingService.status(user);
  }
}
