import { IsIn } from "class-validator";

export class ReactDiaryDto {
  @IsIn(["heart", "hug", "kiss"])
  reaction!: "heart" | "hug" | "kiss";
}
