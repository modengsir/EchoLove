"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, AuthResult } from "../../lib/api";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

export function LoginForm() {
  const router = useRouter();
  const { hydrate, setAuth } = useAuthStore();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await apiRequest<AuthResult>("/auth/login", {
        method: "POST",
        body: { email, password }
      });
      setAuth(result);
      router.push(result.user.role === "husband" ? "/husband" : "/wife");
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-soft">
      <div>
        <p className="text-sm font-semibold text-coral">欢迎回来</p>
        <h1 className="mt-2 text-3xl font-bold">登录 EchoLove</h1>
      </div>

      <label className="mt-8 block text-sm font-semibold">
        邮箱
        <Input className="mt-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      </label>

      <label className="mt-5 block text-sm font-semibold">
        密码
        <Input
          className="mt-2"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
        />
      </label>

      {error ? <p className="mt-4 rounded-2xl bg-[#FFF0E8] px-4 py-3 text-sm text-[#B94A2A]">{error}</p> : null}

      <Button className="mt-7 w-full" type="submit" disabled={loading}>
        {loading ? "登录中..." : "登录"}
      </Button>

      <div className="mt-5 text-center text-sm text-[#795548]">
        还没有账号？ <ButtonLink href="/register" variant="ghost" className="min-h-0 px-1 py-0">去注册</ButtonLink>
      </div>
    </form>
  );
}
