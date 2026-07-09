import { Module } from "@nestjs/common";
import { LlmModule } from "../llm/llm.module";
import { MemoryService } from "./memory.service";

@Module({
  imports: [LlmModule],
  providers: [MemoryService],
  exports: [MemoryService]
})
export class MemoryModule {}
