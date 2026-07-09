"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";
import { apiRequest, InviteLetterResult } from "../../lib/api";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";

export function InviteClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get("code")?.toUpperCase() || "";
  const { hydrate, hydrated, token, user } = useAuthStore();
  const [letter, setLetter] = useState<InviteLetterResult | null>(null);
  const [typedLength, setTypedLength] = useState(0);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const openingLetter = letter?.openingLetter || "";
  const typedLetter = useMemo(() => openingLetter.slice(0, typedLength), [openingLetter, typedLength]);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (code) {
      void loadLetter();
    }
  }, [code]);

  useEffect(() => {
    if (!openingLetter) {
      return;
    }
    setTypedLength(0);
    const timer = window.setInterval(() => {
      setTypedLength((current) => {
        if (current >= openingLetter.length) {
          window.clearInterval(timer);
          return current;
        }
        return current + 1;
      });
    }, 38);
    return () => window.clearInterval(timer);
  }, [openingLetter]);

  async function loadLetter() {
    const data = await apiRequest<InviteLetterResult>(`/persona/invite-letter?code=${encodeURIComponent(code)}`);
    setLetter(data);
  }

  async function acceptInvite() {
    if (!letter?.valid) {
      setMessage("这个邀请已经失效，请让他重新生成一次。");
      return;
    }
    if (!token) {
      router.push(`/register?role=wife&code=${code}`);
      return;
    }
    if (user?.role !== "wife") {
      setMessage("请使用老婆端账号接受邀请。");
      return;
    }
    setLoading(true);
    setMessage("");
    try {
      await apiRequest("/binding/join", {
        method: "POST",
        token,
        body: { inviteCode: code }
      });
      router.push("/wife");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "接受邀请失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#F8EFE8] px-5 py-8 text-coffee">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl flex-col justify-center">
        <motion.section
          initial={{ opacity: 0, rotateX: 18, y: 30 }}
          animate={{ opacity: 1, rotateX: 0, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="relative rounded-[28px] border border-[#EDD1C3] bg-[#FFFDF9] px-6 py-8 shadow-[0_30px_80px_rgba(78,52,46,0.16)] md:px-12 md:py-12"
        >
          <div className="absolute left-8 top-0 h-16 w-px bg-[#E9C6B6]" />
          <div className="absolute right-8 top-0 h-16 w-px bg-[#E9C6B6]" />

          <p className="text-sm font-semibold text-coral">来自 {letter?.husbandName || "他"} 的开场白</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-bold leading-tight">他亲手为你做了一份礼物</h1>

          <div className="mt-8 min-h-64 rounded-2xl bg-[#FFF8F3] p-6 text-lg leading-10 text-[#5D4037]">
            {letter?.valid === false ? (
              <p>这封信已经过期了。让他重新生成一个邀请链接吧。</p>
            ) : (
              <p className="whitespace-pre-wrap">{typedLetter || "正在展开信纸..."}</p>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <p className="text-lg font-semibold">-- {letter?.husbandName || "他"}</p>
          </div>

          {message ? <p className="mt-5 rounded-2xl bg-[#FFF0E8] px-4 py-3 text-sm text-[#B94A2A]">{message}</p> : null}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button onClick={acceptInvite} disabled={!hydrated || loading || !code || letter?.valid === false}>
              {loading ? "绑定中..." : token ? "点开他的心意" : "注册并点开他的心意"}
            </Button>
            <ButtonLink href="/login" variant="secondary">已有账号登录</ButtonLink>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
