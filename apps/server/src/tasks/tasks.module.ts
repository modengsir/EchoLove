import { Module } from "@nestjs/common";
import { ScheduleModule } from "@nestjs/schedule";
import { LlmModule } from "../llm/llm.module";
import { TasksService } from "./tasks.service";

@Module({
  imports: [ScheduleModule.forRoot(), LlmModule],
  providers: [TasksService]
})
export class TasksModule {}
