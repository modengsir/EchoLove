import { HttpStatus } from "@nestjs/common";

export class BusinessException extends Error {
  constructor(
    public readonly code: number,
    message: string,
    public readonly statusCode: HttpStatus = HttpStatus.BAD_REQUEST
  ) {
    super(message);
  }
}
