"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, AuthResult, SetupStatusResult } from "../../lib/api";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

const providerDefaults: Record<string, { baseUrl: string; chatModel: string; embeddingModel: string; apiKeyPlaceholder: string }> = {
  deepseek: {
    baseUrl: "https://api.deepseek.com/v1",
    chatModel: "deepseek-chat",
    embeddingModel: "deepseek-chat",
    apiKeyPlaceholder: "sk-..."
  },
  openai: {
    baseUrl: "https://api.openai.com/v1",
    chatModel: "gpt-4o-mini",
    embeddingModel: "text-embedding-3-small",
    apiKeyPlaceholder: "sk-..."
  },
  ollama: {
    baseUrl: "http://host.docker.internal:11434/v1",
    chatModel: "qwen2.5:7b",
    embeddingModel: "nomic-embed-text",
    apiKeyPlaceholder: "Ollama 可留空"
  },
  compatible: {
    baseUrl: "https://api.example.com/v1",
    chatModel: "model-name",
    embeddingModel: "embedding-model-name",
    apiKeyPlaceholder: "填入你的兼容 Provider Key"
  }
};

type Role = "husband" | "wife";

export function SetupClient() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [status, setStatus] = useState<SetupStatusResult | null>(null);
  const [step, setStep] = useState(0);
  const [provider, setProvider] = useState("deepseek");
  const [baseUrl, setBaseUrl] = useState(providerDefaults.deepseek.baseUrl);
  const [apiKey, setApiKey] = useState("");
  const [chatModel, setChatModel] = useState(providerDefaults.deepseek.chatModel);
  const [embeddingModel, setEmbeddingModel] = useState(providerDefaults.deepseek.embeddingModel);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nickname, setNickname] = useState("");
  const [role, setRole] = useState<Role>("husband");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void loadStatus();
  }, []);

  function selectProvider(value: string) {
    const defaults = providerDefaults[value] || providerDefaults.compatible;
    setProvider(value);
    setBaseUrl(defaults.baseUrl);
    setChatModel(defaults.chatModel);
    setEmbeddingModel(defaults.embeddingModel);
  }

  async function loadStatus() {
    const data = await apiRequest<SetupStatusResult>("/setup/status");
    setStatus(data);
    setStep(data.dbConnected ? 1 : 0);
    if (!data.needsSetup && data.userCount > 0) {
      router.push("/");
    }
  }

  async function testLlm() {
    setLoading(true);
    setNotice("");
    try {
      await apiRequest("/setup/test-llm", {
        method: "POST",
        body: { provider, baseUrl, apiKey, chatModel }
      });
      setNotice("LLM 连接测试通过。");
      setStep(2);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "LLM 测试失败");
    } finally {
      setLoading(false);
    }
  }

  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setNotice("");
    try {
      const result = await apiRequest<AuthResult>("/setup/complete", {
        method: "POST",
        body: { provider, baseUrl, apiKey, chatModel, embeddingModel, email, password, nickname, role }
      });
      setAuth(result);
      router.push(role === "husband" ? "/husband" : "/wife");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "安装失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-cream px-5 py-8 text-coffee">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between border-b border-[#EED4C8] pb-6">
          <div>
            <p className="text-sm font-semibold text-coral">EchoLove 安装向导</p>
            <h1 className="mt-2 text-3xl font-bold">10分钟把家里的分身跑起来</h1>
          </div>
          <ButtonLink href="/" variant="secondary">首页</ButtonLink>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="rounded-2xl bg-white p-5 shadow-soft">
            {["数据库", "LLM 配置", "第一个账户"].map((label, index) => (
              <div key={label} className={`rounded-2xl px-4 py-3 text-sm font-semibold ${step === index ? "bg-[#FFF3EC] text-coral" : "text-[#8D6E63]"}`}>
                {index + 1}. {label}
              </div>
            ))}
          </aside>

          <section className="rounded-2xl bg-white p-6 shadow-soft">
            {step === 0 ? (
              <div>
                <p className="text-sm font-semibold text-coral">数据库连接</p>
                <h2 className="mt-2 text-2xl font-bold">{status?.dbConnected ? "数据库已连接" : "正在等待数据库"}</h2>
                <p className="mt-4 leading-7 text-[#6D4C41]">{status?.error || "如果你用 Docker Compose 启动，通常等几秒健康检查完成即可。"}</p>
                <Button className="mt-5" onClick={loadStatus}>重新检测</Button>
              </div>
            ) : null}

            {step === 1 ? (
              <div>
                <p className="text-sm font-semibold text-coral">BYOK LLM 配置</p>
                <h2 className="mt-2 text-2xl font-bold">选择你的 OpenAI 兼容 Provider</h2>
                <div className="mt-6 grid gap-4">
                  <label className="text-sm font-semibold">
                    Provider
                    <select className="mt-2 h-11 w-full rounded-2xl border border-[#E8CFC3] bg-white px-4 outline-none focus:border-coral" value={provider} onChange={(event) => selectProvider(event.target.value)}>
                      <option value="deepseek">DeepSeek</option>
                      <option value="openai">OpenAI 兼容</option>
                      <option value="ollama">Ollama</option>
                      <option value="compatible">自定义兼容接口</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">Base URL<Input className="mt-2" value={baseUrl} onChange={(event) => setBaseUrl(event.target.value)} /></label>
                  <label className="text-sm font-semibold">API Key<Input className="mt-2" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={providerDefaults[provider]?.apiKeyPlaceholder} /></label>
                  <label className="text-sm font-semibold">聊天模型<Input className="mt-2" value={chatModel} onChange={(event) => setChatModel(event.target.value)} /></label>
                  <label className="text-sm font-semibold">Embedding 模型<Input className="mt-2" value={embeddingModel} onChange={(event) => setEmbeddingModel(event.target.value)} /></label>
                </div>
                <div className="mt-6 flex gap-3">
                  <Button onClick={testLlm} disabled={loading}>{loading ? "测试中..." : "测试连接"}</Button>
                  <Button variant="secondary" onClick={() => setStep(2)}>跳过测试</Button>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <form onSubmit={complete}>
                <p className="text-sm font-semibold text-coral">创建第一个账户</p>
                <h2 className="mt-2 text-2xl font-bold">这个账户会成为系统里的第一位用户</h2>
                <div className="mt-6 grid gap-4">
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#FFF3EC] p-2">
                    {(["husband", "wife"] as Role[]).map((item) => (
                      <button key={item} type="button" onClick={() => setRole(item)} className={`min-h-11 rounded-xl text-sm font-semibold ${role === item ? "bg-white text-coral shadow-sm" : "text-[#795548]"}`}>
                        {item === "husband" ? "老公端" : "老婆端"}
                      </button>
                    ))}
                  </div>
                  <label className="text-sm font-semibold">昵称<Input className="mt-2" value={nickname} onChange={(event) => setNickname(event.target.value)} required /></label>
                  <label className="text-sm font-semibold">邮箱<Input className="mt-2" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
                  <label className="text-sm font-semibold">密码<Input className="mt-2" type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
                </div>
                <Button className="mt-6" type="submit" disabled={loading}>{loading ? "初始化中..." : "完成安装"}</Button>
              </form>
            ) : null}

            {notice ? <p className="mt-5 rounded-2xl bg-[#FFF3EC] px-4 py-3 text-sm text-[#795548]">{notice}</p> : null}
          </section>
        </div>
      </div>
    </main>
  );
}
