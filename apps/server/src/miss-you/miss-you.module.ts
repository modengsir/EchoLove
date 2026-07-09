import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { MissYouController } from "./miss-you.controller";
import { MissYouService } from "./miss-you.service";

@Module({
  imports: [AuthModule],
  controllers: [MissYouController],
  providers: [MissYouService],
  exports: [MissYouService]
})
export class MissYouModule {}
