import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { RolesGuard } from "../common/guards/roles.guard";
import { BindingController } from "./binding.controller";
import { BindingService } from "./binding.service";

@Module({
  imports: [AuthModule],
  controllers: [BindingController],
  providers: [BindingService, JwtAuthGuard, RolesGuard]
})
export class BindingModule {}
