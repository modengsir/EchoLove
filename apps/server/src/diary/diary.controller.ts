import { Body, Controller, Get, Param, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { CreateDiaryDto } from "./dto/create-diary.dto";
import { ReactDiaryDto } from "./dto/react-diary.dto";
import { DiaryService } from "./diary.service";

@Controller("diary")
@UseGuards(JwtAuthGuard, RolesGuard)
export class DiaryController {
  constructor(private readonly diaryService: DiaryService) {}

  @Post()
  @Roles(UserRole.husband)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateDiaryDto) {
    return this.diaryService.createOrUpdate(user, dto);
  }

  @Get("timeline")
  @Roles(UserRole.husband, UserRole.wife)
  timeline(@CurrentUser() user: AuthUser, @Query("take") take?: string) {
    return this.diaryService.timeline(user, Number(take) || 20);
  }

  @Post(":id/reaction")
  @Roles(UserRole.wife)
  react(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: ReactDiaryDto) {
    return this.diaryService.react(user, id, dto);
  }
}
