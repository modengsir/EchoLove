"use client";

import { FormEvent, useState } from "react";
import { AdminDashboardResult, apiRequest } from "../../lib/api";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

export function AdminClient() {
  const [password, setPassword] = useState("");
  const [data, setData] = useState<AdminDashboardResult | null>(null);
  const [notice, setNotice] = useState("");

  async function load(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    try {
      setData(await apiRequest<AdminDashboardResult>("/admin/dashboard", {
        headers: { "x-admin-password": password }
      }));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "加载失败");
    }
  }

  return (
    <main className="min-h-screen bg-cream px-5 py-8 text-coffee">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-4 border-b border-[#EED4C8] pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-coral">EchoLove Admin</p>
            <h1 className="mt-2 text-3xl font-bold">运营看板</h1>
          </div>
          <ButtonLink href="/" variant="secondary">首页</ButtonLink>
        </header>

        <form onSubmit={load} className="mt-8 flex max-w-lg gap-3 rounded-2xl bg-white p-4 shadow-soft">
          <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="ADMIN_PASSWORD" required />
          <Button type="submit">进入</Button>
        </form>
        {notice ? <p className="mt-4 rounded-2xl bg-[#FFF3EC] px-4 py-3 text-sm text-[#795548]">{notice}</p> : null}

        {data ? (
          <div className="mt-8 space-y-6">
            <section className="grid gap-4 md:grid-cols-3">
              <Metric label="用户" value={data.totals.users} />
              <Metric label="绑定关系" value={data.totals.bindings} />
              <Metric label="消息" value={data.totals.messages} />
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-soft">
              <p className="text-sm font-semibold text-coral">情绪模式分布</p>
              <div className="mt-4 grid gap-3 md:grid-cols-5">
                {data.emotionDistribution.map((item) => <Metric key={item.mode || "unknown"} label={item.mode || "unknown"} value={item.count} />)}
              </div>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-soft">
              <p className="text-sm font-semibold text-coral">Angry 安抚成功率</p>
              <h2 className="mt-2 text-3xl font-bold">{data.angryComfort.successRate}%</h2>
              <p className="mt-2 text-[#6D4C41]">{data.angryComfort.improved}/{data.angryComfort.sessions} 个生气会话强度下降</p>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-soft">
              <p className="text-sm font-semibold text-coral">差评明细</p>
              <div className="mt-4 space-y-3">
                {data.negativeFeedback.map((item) => (
                  <article key={item.id} className="rounded-2xl bg-[#FFF8F3] p-4">
                    <p className="text-xs font-semibold text-[#8D6E63]">{item.reason || "未填写原因"} · {item.emotionMode || "unknown"}</p>
                    <p className="mt-2 leading-7">{item.contentPreview}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-soft">
      <p className="text-sm font-semibold text-[#8D6E63]">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
