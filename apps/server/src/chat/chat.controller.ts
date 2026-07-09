import { Body, Controller, Get, Post, Query, Res, UseGuards } from "@nestjs/common";
import { UserRole } from "@prisma/client";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { Roles } from "../common/decorators/roles.decorator";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { AuthUser } from "../common/types/auth-user";
import { ChatService } from "./chat.service";
import { FeedbackDto } from "./dto/feedback.dto";
import { SendMessageDto } from "./dto/send-message.dto";

@Controller("chat")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.wife)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post("send")
  send(@CurrentUser() user: AuthUser, @Body() dto: SendMessageDto, @Res() response: any) {
    return this.chatService.streamSend(user, dto, response);
  }

  @Get("history")
  history(@CurrentUser() user: AuthUser, @Query("cursor") cursor?: string, @Query("take") take?: string) {
    return this.chatService.history(user, cursor, take ? Number(take) : 30);
  }

  @Post("feedback")
  feedback(@CurrentUser() user: AuthUser, @Body() dto: FeedbackDto) {
    return this.chatService.feedback(user, dto);
  }
}
