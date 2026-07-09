import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { EmotionModule } from "../emotion/emotion.module";
import { LlmModule } from "../llm/llm.module";
import { MemoryModule } from "../memory/memory.module";
import { PromptAssemblerModule } from "../prompt-assembler/prompt-assembler.module";
import { ChatController } from "./chat.controller";
import { ChatService } from "./chat.service";
import { OutputSafetyService } from "./output-safety.service";

@Module({
  imports: [AuthModule, EmotionModule, LlmModule, MemoryModule, PromptAssemblerModule],
  controllers: [ChatController],
  providers: [ChatService, OutputSafetyService]
})
export class ChatModule {}
