import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { CreateMemoryVaultDto } from "./dto/create-memory-vault.dto";
import { UpdateMemoryVaultDto } from "./dto/update-memory-vault.dto";
import { MemoryVaultService } from "./memory-vault.service";

@Controller("memory-vault")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.husband, UserRole.wife)
export class MemoryVaultController {
  constructor(private readonly memoryVaultService: MemoryVaultService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.memoryVaultService.list(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateMemoryVaultDto) {
    return this.memoryVaultService.create(user, dto);
  }

  @Patch(":id")
  update(@CurrentUser() user: AuthUser, @Param("id") id: string, @Body() dto: UpdateMemoryVaultDto) {
    return this.memoryVaultService.update(user, id, dto);
  }

  @Delete(":id")
  delete(@CurrentUser() user: AuthUser, @Param("id") id: string) {
    return this.memoryVaultService.delete(user, id);
  }
}
