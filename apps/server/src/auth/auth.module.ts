import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { EmailAuthProvider } from "./email-auth.provider";
import { TokenService } from "./token.service";

@Module({
  controllers: [AuthController],
  providers: [AuthService, EmailAuthProvider, TokenService],
  exports: [TokenService]
})
export class AuthModule {}
