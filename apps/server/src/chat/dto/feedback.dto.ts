import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";

export class FeedbackDto {
  @IsString()
  messageId!: string;

  @IsIn([1, -1])
  feedback!: 1 | -1;

  @IsOptional()
  @IsIn(["too_cheesy", "too_cold", "too_long", "wrong_tone", "wrong_fact"])
  reason?: "too_cheesy" | "too_cold" | "too_long" | "wrong_tone" | "wrong_fact";

  @IsOptional()
  @IsString()
  @MaxLength(500)
  correctFact?: string;
}
