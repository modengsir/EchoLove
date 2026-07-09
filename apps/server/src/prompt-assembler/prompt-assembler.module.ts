import { Module } from "@nestjs/common";
import { PromptAssemblerService } from "./prompt-assembler.service";

@Module({
  providers: [PromptAssemblerService],
  exports: [PromptAssemblerService]
})
export class PromptAssemblerModule {}
