import { IsOptional, IsString, MaxLength } from "class-validator";

export class CreateMissYouDto {
  @IsOptional()
  @IsString()
  @MaxLength(80)
  contextNote?: string;
}
