import { Controller, Get, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(JwtAuthGuard, RolesGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("husband")
  @Roles(UserRole.husband)
  husband(@CurrentUser() user: AuthUser) {
    return this.dashboardService.husband(user);
  }

  @Get("wife")
  @Roles(UserRole.wife)
  wife(@CurrentUser() user: AuthUser) {
    return this.dashboardService.wife(user);
  }
}
