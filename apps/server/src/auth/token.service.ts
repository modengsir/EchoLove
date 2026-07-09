import { Injectable } from "@nestjs/common";
import { createHmac, timingSafeEqual } from "crypto";
import { UserRole } from "@prisma/client";
import { BusinessErrorCode } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";

interface TokenPayload extends AuthUser {
  iat: number;
  exp: number;
}

@Injectable()
export class TokenService {
  private readonly ttlSeconds = 60 * 60 * 24 * 7;

  sign(user: AuthUser): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: TokenPayload = {
      ...user,
      iat: now,
      exp: now + this.ttlSeconds
    };

    const header = this.base64UrlJson({
      alg: "HS256",
      typ: "JWT"
    });
    const body = this.base64UrlJson(payload);
    const signature = this.signPart(`${header}.${body}`);

    return `${header}.${body}.${signature}`;
  }

  verify(token: string): AuthUser {
    const [header, body, signature] = token.split(".");
    if (!header || !body || !signature) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "登录状态无效，请重新登录", 401);
    }

    const expected = this.signPart(`${header}.${body}`);
    if (!this.safeEqual(signature, expected)) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "登录状态无效，请重新登录", 401);
    }

    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as TokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      throw new BusinessException(BusinessErrorCode.Unauthorized, "登录已过期，请重新登录", 401);
    }

    return {
      userId: payload.userId,
      role: payload.role,
      bindingId: payload.bindingId ?? null
    };
  }

  private base64UrlJson(value: unknown): string {
    return Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
  }

  private signPart(value: string): string {
    return createHmac("sha256", this.secret()).update(value).digest("base64url");
  }

  private safeEqual(left: string, right: string): boolean {
    const leftBuffer = Buffer.from(left);
    const rightBuffer = Buffer.from(right);
    return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
  }

  private secret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 16) {
      throw new BusinessException(BusinessErrorCode.InternalError, "JWT_SECRET 未正确配置", 500);
    }
    return secret;
  }
}
