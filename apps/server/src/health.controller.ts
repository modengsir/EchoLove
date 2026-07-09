import { Controller, Get } from "@nestjs/common";
import { ok } from "@echolove/shared";
import { PrismaService } from "./prisma/prisma.service";

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get("health")
  async health() {
    await this.prisma.$queryRaw`SELECT 1`;

    return ok({
      service: "server",
      status: "ok"
    });
  }
}
