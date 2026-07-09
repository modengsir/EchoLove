import { User, UserRole } from "@prisma/client";

export interface RegisterInput {
  email: string;
  password: string;
  role: UserRole;
  nickname?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthProvider {
  register(input: RegisterInput): Promise<User>;
  validateUser(input: LoginInput): Promise<User>;
}
