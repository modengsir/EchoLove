import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from "@nestjs/common";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../business.exception";

interface JsonResponse {
  status: (statusCode: number) => {
    json: (body: unknown) => void;
  };
}

@Catch()
export class BusinessExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<JsonResponse>();

    if (exception instanceof BusinessException) {
      response.status(exception.statusCode).json({
        code: exception.code,
        msg: exception.message,
        data: null
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message =
        typeof body === "object" && body !== null && "message" in body
          ? Array.isArray(body.message)
            ? body.message.join("; ")
            : String(body.message)
          : exception.message;

      response.status(status).json({
        code: status === HttpStatus.UNAUTHORIZED ? BusinessErrorCode.Unauthorized : BusinessErrorCode.ValidationFailed,
        msg: message,
        data: null
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      code: BusinessErrorCode.InternalError,
      msg: "服务器开小差了，请稍后再试",
      data: null
    });
  }
}
