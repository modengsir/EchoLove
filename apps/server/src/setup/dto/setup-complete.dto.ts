import { IsEmail, IsEnum, IsOptional, IsString, IsUrl, MinLength } from "class-validator";
import { UserRole } from "@prisma/client";

export class SetupCompleteDto {
  @IsString()
  provider!: string;

  @IsUrl({ require_tld: false })
  baseUrl!: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsString()
  chatModel!: string;

  @IsString()
  embeddingModel!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  nickname?: string;

  @IsEnum(UserRole)
  role!: UserRole;
}
