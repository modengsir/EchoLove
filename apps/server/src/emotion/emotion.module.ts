import { Module } from "@nestjs/common";
import { LlmModule } from "../llm/llm.module";
import { EmotionRoutingService } from "./emotion-routing.service";

@Module({
  imports: [LlmModule],
  providers: [EmotionRoutingService],
  exports: [EmotionRoutingService]
})
export class EmotionModule {}
