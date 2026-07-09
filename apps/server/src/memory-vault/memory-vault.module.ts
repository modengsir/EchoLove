import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { LlmModule } from "../llm/llm.module";
import { MemoryVaultController } from "./memory-vault.controller";
import { MemoryVaultService } from "./memory-vault.service";

@Module({
  imports: [AuthModule, LlmModule],
  controllers: [MemoryVaultController],
  providers: [MemoryVaultService],
  exports: [MemoryVaultService]
})
export class MemoryVaultModule {}
