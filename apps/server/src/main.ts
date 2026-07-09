import { ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";
import "reflect-metadata";
import { AppModule } from "./app.module";
import { BusinessExceptionFilter } from "./common/filters/business-exception.filter";
import { loadEnv } from "./config/env";

async function bootstrap() {
  const env = loadEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    cors: true
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true
    })
  );
  app.useGlobalFilters(new BusinessExceptionFilter());
  app.useStaticAssets(join(process.cwd(), "uploads"), { prefix: "/uploads/" });

  await app.listen(env.PORT);
}

void bootstrap();
