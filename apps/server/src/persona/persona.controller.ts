import { Body, Controller, Get, Post, Query, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { SaveQuestionnaireDto } from "./dto/save-questionnaire.dto";
import { PersonaService } from "./persona.service";

@Controller("persona")
export class PersonaController {
  constructor(private readonly personaService: PersonaService) {}

  @Get("questionnaire")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.husband)
  questionnaire(@CurrentUser() user: AuthUser) {
    return this.personaService.getQuestionnaire(user);
  }

  @Post("questionnaire")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.husband)
  saveQuestionnaire(@CurrentUser() user: AuthUser, @Body() dto: SaveQuestionnaireDto) {
    return this.personaService.saveQuestionnaire(user, dto);
  }

  @Get("invite-letter")
  inviteLetter(@Query("code") code: string) {
    return this.personaService.getInviteLetter(code || "");
  }
}
