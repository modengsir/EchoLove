import { Type } from "class-transformer";
import { IsArray, IsDateString, IsNumber, IsOptional, IsString, Max, Min, MinLength } from "class-validator";

export class CreateDiaryDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  workTags?: string[];

  @IsString()
  @MinLength(1)
  rawContent!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(24)
  overtimeHours?: number;

  @IsOptional()
  @IsDateString()
  diaryDate?: string;
}
