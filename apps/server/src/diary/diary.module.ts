import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LlmModule } from "../llm/llm.module";
import { DiaryController } from "./diary.controller";
import { DiaryService } from "./diary.service";

@Module({
  imports: [AuthModule, LlmModule],
  controllers: [DiaryController],
  providers: [DiaryService],
  exports: [DiaryService]
})
export class DiaryModule {}
