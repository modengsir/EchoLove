import { IsOptional, IsString, IsUrl } from "class-validator";

export class TestLlmDto {
  @IsString()
  provider!: string;

  @IsUrl({ require_tld: false })
  baseUrl!: string;

  @IsOptional()
  @IsString()
  apiKey?: string;

  @IsString()
  chatModel!: string;
}
