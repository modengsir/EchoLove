import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AdminModule } from "./admin/admin.module";
import { AuthModule } from "./auth/auth.module";
import { BindingModule } from "./binding/binding.module";
import { ChatModule } from "./chat/chat.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { DiaryModule } from "./diary/diary.module";
import { EmotionModule } from "./emotion/emotion.module";
import { HealthController } from "./health.controller";
import { LlmModule } from "./llm/llm.module";
import { MemoryModule } from "./memory/memory.module";
import { MemoryVaultModule } from "./memory-vault/memory-vault.module";
import { MissYouModule } from "./miss-you/miss-you.module";
import { PersonaModule } from "./persona/persona.module";
import { PromptAssemblerModule } from "./prompt-assembler/prompt-assembler.module";
import { PrismaModule } from "./prisma/prisma.module";
import { SetupModule } from "./setup/setup.module";
import { TasksModule } from "./tasks/tasks.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true
    }),
    PrismaModule,
    AuthModule,
    BindingModule,
    LlmModule,
    EmotionModule,
    PromptAssemblerModule,
    MemoryModule,
    ChatModule,
    PersonaModule,
    DiaryModule,
    MissYouModule,
    MemoryVaultModule,
    DashboardModule,
    TasksModule,
    SetupModule,
    AdminModule
  ],
  controllers: [HealthController]
})
export class AppModule {}
