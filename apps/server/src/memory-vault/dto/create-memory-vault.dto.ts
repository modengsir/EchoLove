import { IsArray, IsDateString, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateMemoryVaultDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title!: string;

  @IsString()
  @MinLength(1)
  content!: string;

  @IsOptional()
  @IsDateString()
  memoryDate?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photos?: string[];
}
