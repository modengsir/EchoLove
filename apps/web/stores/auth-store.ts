"use client";

import { create } from "zustand";
import { AuthResult, AuthUser } from "../lib/api";

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  hydrated: boolean;
  hydrate: () => void;
  setAuth: (result: AuthResult) => void;
  clear: () => void;
}

const STORAGE_KEY = "echolove.auth";

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  hydrated: false,
  hydrate: () => {
    if (typeof window === "undefined") {
      return;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      set({ hydrated: true });
      return;
    }
    const parsed = JSON.parse(raw) as AuthResult;
    set({
      token: parsed.token,
      user: parsed.user,
      hydrated: true
    });
  },
  setAuth: (result) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    }
    set({ token: result.token, user: result.user, hydrated: true });
  },
  clear: () => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    set({ token: null, user: null, hydrated: true });
  }
}));
