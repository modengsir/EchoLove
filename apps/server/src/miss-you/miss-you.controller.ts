import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { CreateMissYouDto } from "./dto/create-miss-you.dto";
import { MissYouService } from "./miss-you.service";

@Controller("miss-you")
@UseGuards(JwtAuthGuard, RolesGuard)
export class MissYouController {
  constructor(private readonly missYouService: MissYouService) {}

  @Post()
  @Roles(UserRole.husband)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMissYouDto) {
    return this.missYouService.create(user, dto);
  }

  @Get("latest")
  @Roles(UserRole.wife)
  latest(@CurrentUser() user: AuthUser) {
    return this.missYouService.latest(user);
  }
}
