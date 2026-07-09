import { AuthUser } from "./auth-user";

export interface RequestWithUser {
  headers: {
    authorization?: string;
  };
  user?: AuthUser;
}
