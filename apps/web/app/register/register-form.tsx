"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest, AuthResult } from "../../lib/api";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

type Role = "husband" | "wife";

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteCode = searchParams.get("code")?.toUpperCase() || "";
  const initialRole = useMemo<Role>(() => {
    const role = searchParams.get("role");
    if (role === "husband" || role === "wife") {
      return role;
    }
    return inviteCode ? "wife" : "husband";
  }, [inviteCode, searchParams]);

  const { hydrate, setAuth } = useAuthStore();
  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState("");
  const [nickname, setNickname] = useState("");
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
      const result = await apiRequest<AuthResult>("/auth/register", {
        method: "POST",
        body: { email, password, role, nickname }
      });
      setAuth(result);

      if (role === "wife" && inviteCode) {
        await apiRequest("/binding/join", {
          method: "POST",
          token: result.token,
          body: { inviteCode }
        });
      }

      router.push(role === "husband" ? "/husband" : "/wife");
    } catch (err) {
      setError(err instanceof Error ? err.message : "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-soft">
      <p className="text-sm font-semibold text-coral">创建账号</p>
      <h1 className="mt-2 text-3xl font-bold">把这份心意放进自己的服务器</h1>

      <div className="mt-7 grid grid-cols-2 gap-3 rounded-2xl bg-[#FFF3EC] p-2">
        {(["husband", "wife"] as Role[]).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setRole(item)}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${
              role === item ? "bg-white text-coral shadow-sm" : "text-[#795548]"
            }`}
          >
            {item === "husband" ? "老公端" : "老婆端"}
          </button>
        ))}
      </div>

      {inviteCode ? (
        <p className="mt-4 rounded-2xl bg-[#EEF6F3] px-4 py-3 text-sm text-[#315D55]">
          邀请码：{inviteCode}
        </p>
      ) : null}

      <label className="mt-6 block text-sm font-semibold">
        昵称
        <Input className="mt-2" value={nickname} onChange={(event) => setNickname(event.target.value)} required />
      </label>

      <label className="mt-5 block text-sm font-semibold">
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
        {loading ? "创建中..." : role === "husband" ? "为她创建分身" : "接受他的心意"}
      </Button>

      <div className="mt-5 text-center text-sm text-[#795548]">
        已有账号？ <ButtonLink href="/login" variant="ghost" className="min-h-0 px-1 py-0">去登录</ButtonLink>
      </div>
    </form>
  );
}
