import { IsString, Length } from "class-validator";

export class JoinBindingDto {
  @IsString()
  @Length(8, 8)
  inviteCode!: string;
}
