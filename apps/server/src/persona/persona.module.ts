import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PersonaController } from "./persona.controller";
import { PersonaService } from "./persona.service";

@Module({
  imports: [AuthModule],
  controllers: [PersonaController],
  providers: [PersonaService]
})
export class PersonaModule {}
