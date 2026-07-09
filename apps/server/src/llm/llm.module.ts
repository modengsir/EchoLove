import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { OpenAICompatibleProvider } from "./openai-compatible.provider";

export const LLM_PROVIDER = Symbol("LLM_PROVIDER");

@Module({
  imports: [PrismaModule],
  providers: [
    OpenAICompatibleProvider,
    {
      provide: LLM_PROVIDER,
      useExisting: OpenAICompatibleProvider
    }
  ],
  exports: [LLM_PROVIDER, OpenAICompatibleProvider]
})
export class LlmModule {}
