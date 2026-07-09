"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  API_BASE_URL,
  apiRequest,
  BindingStatus,
  ChatHistoryItem,
  ChatHistoryResult,
  DiaryTimelineResult,
  MemoryVaultItem,
  MemoryVaultListResult,
  streamChatMessage,
  WifeDashboardResult
} from "../../lib/api";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";

const feedbackReasons = [
  ["too_cheesy", "太肉麻"],
  ["too_cold", "太冷淡"],
  ["too_long", "太啰嗦"],
  ["wrong_tone", "语气不像"],
  ["wrong_fact", "说错事实"]
] as const;

type LocalMessage = ChatHistoryItem & { pending?: boolean };
type WifeTab = "home" | "chat" | "diary" | "vault" | "settings";

export function WifeDashboard() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { hydrate, hydrated, token, user, clear } = useAuthStore();
  const [tab, setTab] = useState<WifeTab>("home");
  const [status, setStatus] = useState<BindingStatus | null>(null);
  const [dashboard, setDashboard] = useState<WifeDashboardResult | null>(null);
  const [timeline, setTimeline] = useState<DiaryTimelineResult | null>(null);
  const [vault, setVault] = useState<MemoryVaultItem[]>([]);
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [notice, setNotice] = useState("");
  const [sending, setSending] = useState(false);
  const [vaultTitle, setVaultTitle] = useState("");
  const [vaultContent, setVaultContent] = useState("");
  const [vaultDate, setVaultDate] = useState("");
  const [vaultPhotos, setVaultPhotos] = useState<string[]>([]);

  const bound = status?.isBound === true;
  const partnerName = status?.partner?.nickname || "他";
  const displayMessages = useMemo(() => messages.filter((message) => message.sender !== "system"), [messages]);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    if (!token || user?.role !== "wife") {
      router.push("/login");
      return;
    }
    void loadStatus();
  }, [hydrated, token, user?.role, router]);

  useEffect(() => {
    if (token && bound) {
      void loadBoundData();
    }
  }, [token, bound]);

  useEffect(() => {
    if (tab === "chat") {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, tab]);

  async function loadBoundData() {
    await Promise.all([loadDashboard(), loadHistory(), loadTimeline(), loadVault()]);
  }

  async function loadStatus() {
    if (!token) {
      return;
    }
    const data = await apiRequest<BindingStatus>("/binding/status", { token });
    setStatus(data);
  }

  async function loadDashboard() {
    if (!token) {
      return;
    }
    setDashboard(await apiRequest<WifeDashboardResult>("/dashboard/wife", { token }));
  }

  async function loadHistory() {
    if (!token) {
      return;
    }
    const data = await apiRequest<ChatHistoryResult>("/chat/history?take=40", { token });
    setMessages(data.items);
    const last = data.items[data.items.length - 1];
    if (last) {
      setConversationId(last.conversationId);
    }
  }

  async function loadTimeline() {
    if (!token) {
      return;
    }
    setTimeline(await apiRequest<DiaryTimelineResult>("/diary/timeline?take=30", { token }));
  }

  async function loadVault() {
    if (!token) {
      return;
    }
    const data = await apiRequest<MemoryVaultListResult>("/memory-vault", { token });
    setVault(data.items);
  }

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      return;
    }
    setNotice("");
    await apiRequest("/binding/join", {
      method: "POST",
      token,
      body: { inviteCode: inviteCode.toUpperCase() }
    });
    await loadStatus();
    setNotice("绑定完成。");
  }

  async function markMissYouRead() {
    if (!token) {
      return;
    }
    await apiRequest("/miss-you/latest", { token });
    await loadDashboard();
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !input.trim() || sending) {
      return;
    }

    const content = input.trim();
    setInput("");
    setSending(true);
    setNotice("");
    const wifeMessage: LocalMessage = {
      id: `local-wife-${Date.now()}`,
      conversationId: conversationId || "pending",
      sender: "wife",
      content,
      createdAt: new Date().toISOString(),
      pending: true
    };
    const personaMessage: LocalMessage = {
      id: `local-persona-${Date.now()}`,
      conversationId: conversationId || "pending",
      sender: "persona",
      content: "",
      createdAt: new Date().toISOString(),
      pending: true
    };

    setMessages((current) => [...current, wifeMessage, personaMessage]);
    try {
      await streamChatMessage({
        token,
        content,
        conversationId,
        onDelta: (text) => {
          setMessages((current) => current.map((message) => (message.id === personaMessage.id ? { ...message, content: `${message.content}${text}` } : message)));
        },
        onDone: (eventData) => {
          setConversationId(eventData.conversationId);
          setMessages((current) =>
            current.map((message) => {
              if (message.id === wifeMessage.id) {
                return { ...message, conversationId: eventData.conversationId, pending: false };
              }
              if (message.id === personaMessage.id) {
                return {
                  ...(eventData.message || message),
                  id: eventData.message?.id || message.id,
                  conversationId: eventData.conversationId,
                  sender: "persona",
                  content: eventData.message?.content || message.content,
                  createdAt: eventData.message?.createdAt || message.createdAt,
                  pending: false
                };
              }
              return message;
            })
          );
        }
      });
      void loadDashboard();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "发送失败");
      setMessages((current) => current.filter((message) => message.id !== personaMessage.id));
    } finally {
      setSending(false);
    }
  }

  async function sendFeedback(messageId: string, feedback: 1 | -1, reason?: string) {
    if (!token) {
      return;
    }
    const correctFact = reason === "wrong_fact" ? window.prompt("正确事实是什么？") || "" : undefined;
    await apiRequest("/chat/feedback", {
      method: "POST",
      token,
      body: { messageId, feedback, reason, correctFact }
    });
    setMessages((current) => current.map((message) => (message.id === messageId ? { ...message, feedback } : message)));
  }

  async function reactDiary(id: string, reaction: "heart" | "hug" | "kiss") {
    if (!token) {
      return;
    }
    await apiRequest(`/diary/${id}/reaction`, {
      method: "POST",
      token,
      body: { reaction }
    });
    await Promise.all([loadTimeline(), loadDashboard()]);
  }

  async function submitVault(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !vaultTitle.trim() || !vaultContent.trim()) {
      return;
    }
    await apiRequest("/memory-vault", {
      method: "POST",
      token,
      body: {
        title: vaultTitle,
        content: vaultContent,
        memoryDate: vaultDate || undefined,
        photos: vaultPhotos
      }
    });
    setVaultTitle("");
    setVaultContent("");
    setVaultDate("");
    setVaultPhotos([]);
    await Promise.all([loadVault(), loadDashboard()]);
  }

  async function deleteVault(id: string) {
    if (!token) {
      return;
    }
    await apiRequest(`/memory-vault/${id}`, { method: "DELETE", token });
    await loadVault();
  }

  async function onPhotoChange(files: FileList | null) {
    if (!files) {
      return;
    }
    const compressed = await Promise.all(Array.from(files).slice(0, 6).map((file) => compressImage(file)));
    setVaultPhotos(compressed);
  }

  if (!hydrated || !user) {
    return <main className="min-h-screen bg-cream px-6 py-10 text-coffee" />;
  }

  return (
    <main className="min-h-screen bg-cream text-coffee">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col md:grid md:grid-cols-[240px_1fr]">
        <aside className="hidden border-r border-[#EED4C8] bg-white/72 px-5 py-8 md:block">
          <p className="text-sm font-semibold text-coral">EchoLove</p>
          <h1 className="mt-2 text-2xl font-bold">老婆端</h1>
          <nav className="mt-8 space-y-2 text-sm font-semibold">
            {navItems.map((item) => (
              <button key={item.key} type="button" onClick={() => setTab(item.key)} className={`w-full rounded-2xl px-4 py-3 text-left ${tab === item.key ? "bg-[#FFF3EC] text-coral" : "text-[#8D6E63]"}`}>
                {item.label}
              </button>
            ))}
          </nav>
          <Button className="mt-8 w-full" variant="secondary" onClick={() => { clear(); router.push("/"); }}>退出</Button>
        </aside>

        <section className="flex min-h-screen flex-col pb-14 md:pb-0">
          <header className="sticky top-0 z-10 border-b border-[#EED4C8] bg-cream/92 px-4 py-4 backdrop-blur md:px-8">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-coral">{bound ? `${partnerName}还在忙，但我在` : "等待绑定"}</p>
                <h2 className="mt-1 text-xl font-bold">{bound ? navItems.find((item) => item.key === tab)?.label : "先打开他的邀请"}</h2>
              </div>
              <ButtonLink href="/" variant="secondary" className="hidden sm:inline-flex">首页</ButtonLink>
            </div>
          </header>

          {!bound ? (
            <JoinCard inviteCode={inviteCode} notice={notice} setInviteCode={setInviteCode} join={join} />
          ) : (
            <div className={tab === "chat" ? "flex min-h-0 flex-1 flex-col" : "flex-1 overflow-y-auto px-4 py-6 md:px-8"}>
              {tab === "home" ? <HomeView dashboard={dashboard} openChat={() => setTab("chat")} markMissYouRead={markMissYouRead} /> : null}
              {tab === "chat" ? <ChatView displayMessages={displayMessages} sending={sending} input={input} notice={notice} bottomRef={bottomRef} setInput={setInput} send={send} sendFeedback={sendFeedback} /> : null}
              {tab === "diary" ? <DiaryView timeline={timeline} reactDiary={reactDiary} /> : null}
              {tab === "vault" ? <VaultView vault={vault} vaultTitle={vaultTitle} vaultContent={vaultContent} vaultDate={vaultDate} vaultPhotos={vaultPhotos} setVaultTitle={setVaultTitle} setVaultContent={setVaultContent} setVaultDate={setVaultDate} onPhotoChange={onPhotoChange} submitVault={submitVault} deleteVault={deleteVault} /> : null}
              {tab === "settings" ? <SettingsView dashboard={dashboard} /> : null}
            </div>
          )}
        </section>
      </div>

      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-5 border-t border-[#EED4C8] bg-white/94 py-2 text-center text-xs font-semibold text-[#8D6E63] backdrop-blur md:hidden">
        {navItems.map((item) => (
          <button key={item.key} type="button" onClick={() => setTab(item.key)} className={tab === item.key ? "text-coral" : ""}>{item.mobile}</button>
        ))}
      </nav>
    </main>
  );
}

const navItems: Array<{ key: WifeTab; label: string; mobile: string }> = [
  { key: "home", label: "仪表盘", mobile: "首页" },
  { key: "chat", label: "聊天", mobile: "聊天" },
  { key: "diary", label: "他的拼搏", mobile: "拼搏" },
  { key: "vault", label: "我们的回忆", mobile: "回忆" },
  { key: "settings", label: "设置", mobile: "设置" }
];

function JoinCard({
  inviteCode,
  notice,
  setInviteCode,
  join
}: {
  inviteCode: string;
  notice: string;
  setInviteCode: (value: string) => void;
  join: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-6 py-10">
      <form onSubmit={join} className="w-full rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">接受邀请</p>
        <h2 className="mt-2 text-2xl font-bold">输入他给你的 8 位邀请码</h2>
        <Input className="mt-6" value={inviteCode} onChange={(event) => setInviteCode(event.target.value.toUpperCase())} placeholder="例如 ECHO2026" maxLength={8} required />
        <Button className="mt-4 w-full" type="submit">完成绑定</Button>
        {notice ? <p className="mt-4 rounded-2xl bg-[#EEF6F3] px-4 py-3 text-sm text-[#315D55]">{notice}</p> : null}
      </form>
    </div>
  );
}

function HomeView({
  dashboard,
  openChat,
  markMissYouRead
}: {
  dashboard: WifeDashboardResult | null;
  openChat: () => void;
  markMissYouRead: () => void;
}) {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">动态问候</p>
        <h3 className="mt-2 text-3xl font-bold">{dashboard?.greeting || "他还在忙，但我在"}</h3>
        <p className="mt-4 leading-7 text-[#6D4C41]">重要的事，我会提醒你们真人沟通；此刻的小委屈，先不用一个人扛。</p>
        <Button className="mt-5" onClick={openChat}>今天又被他气到了？先跟我说说</Button>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">想你了通知</p>
        {dashboard?.latestMissYou ? (
          <>
            <h3 className="mt-2 text-2xl font-bold">他刚刚想你了</h3>
            <p className="mt-3 leading-7 text-[#6D4C41]">{dashboard.latestMissYou.contextNote || "没有多说，但他按下了那个按钮。"}</p>
            <Button className="mt-4" variant="secondary" onClick={markMissYouRead}>我看到了</Button>
          </>
        ) : <p className="mt-3 text-[#8D6E63]">还没有新的想你通知。</p>}
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">今日日记</p>
        <p className="mt-3 leading-7 text-[#6D4C41]">{dashboard?.todayDiary?.translatedContent || dashboard?.todayDiary?.rawContent || "他今天还没写日记。"}</p>
      </section>

      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">回忆投喂</p>
        <h3 className="mt-2 text-2xl font-bold">{dashboard?.memoryFeed?.title || "还没有回忆"}</h3>
        <p className="mt-3 leading-7 text-[#6D4C41]">{dashboard?.memoryFeed?.content || "等你们添加第一段共同回忆。"}</p>
      </section>
    </div>
  );
}

function ChatView({
  displayMessages,
  sending,
  input,
  notice,
  bottomRef,
  setInput,
  send,
  sendFeedback
}: {
  displayMessages: LocalMessage[];
  sending: boolean;
  input: string;
  notice: string;
  bottomRef: React.RefObject<HTMLDivElement>;
  setInput: (value: string) => void;
  send: (event: FormEvent<HTMLFormElement>) => void;
  sendFeedback: (messageId: string, feedback: 1 | -1, reason?: string) => void;
}) {
  return (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-6 md:px-8">
        {displayMessages.length === 0 ? (
          <div className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-6 text-center shadow-soft">
            <p className="text-sm font-semibold text-coral">情绪急救入口</p>
            <h3 className="mt-2 text-2xl font-bold">今天又被他气到了？</h3>
            <p className="mt-3 leading-7 text-[#6D4C41]">先跟我说说。重要的事，我会引导你们真人沟通。</p>
          </div>
        ) : null}
        {displayMessages.map((message) => <MessageBubble key={message.id} message={message} onFeedback={sendFeedback} />)}
        <div ref={bottomRef} />
      </div>

      {notice ? <p className="mx-4 mb-3 rounded-2xl bg-[#FFF0E8] px-4 py-3 text-sm text-[#B94A2A] md:mx-8">{notice}</p> : null}

      <form onSubmit={send} className="border-t border-[#EED4C8] bg-white/86 p-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-3xl gap-3">
          <Input value={input} onChange={(event) => setInput(event.target.value)} placeholder="把想说的话发给他..." disabled={sending} />
          <Button type="submit" disabled={sending || !input.trim()} className="shrink-0">{sending ? "发送中" : "发送"}</Button>
        </div>
      </form>
    </>
  );
}

function DiaryView({ timeline, reactDiary }: { timeline: DiaryTimelineResult | null; reactDiary: (id: string, reaction: "heart" | "hug" | "kiss") => void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">拼搏时间线</p>
        <h3 className="mt-2 text-3xl font-bold">奋斗 {timeline?.stats.totalDays || 0} 天 / 熬夜 {timeline?.stats.totalOvertimeHours || 0} 小时</h3>
      </section>
      {timeline?.items.map((item) => (
        <article key={item.id} className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-xs font-semibold text-[#8D6E63]">{formatDate(item.diaryDate)} · {item.workTags.join("、") || "工作"} · {item.overtimeHours}h</p>
          <p className="mt-3 leading-7">{item.translatedContent || item.rawContent}</p>
          <div className="mt-4 flex gap-2">
            <Button type="button" variant={item.wifeReaction === "heart" ? "primary" : "secondary"} onClick={() => reactDiary(item.id, "heart")}>❤️</Button>
            <Button type="button" variant={item.wifeReaction === "hug" ? "primary" : "secondary"} onClick={() => reactDiary(item.id, "hug")}>🤗</Button>
            <Button type="button" variant={item.wifeReaction === "kiss" ? "primary" : "secondary"} onClick={() => reactDiary(item.id, "kiss")}>😘</Button>
          </div>
        </article>
      ))}
    </div>
  );
}

function VaultView({
  vault,
  vaultTitle,
  vaultContent,
  vaultDate,
  vaultPhotos,
  setVaultTitle,
  setVaultContent,
  setVaultDate,
  onPhotoChange,
  submitVault,
  deleteVault
}: {
  vault: MemoryVaultItem[];
  vaultTitle: string;
  vaultContent: string;
  vaultDate: string;
  vaultPhotos: string[];
  setVaultTitle: (value: string) => void;
  setVaultContent: (value: string) => void;
  setVaultDate: (value: string) => void;
  onPhotoChange: (files: FileList | null) => void;
  submitVault: (event: FormEvent<HTMLFormElement>) => void;
  deleteVault: (id: string) => void;
}) {
  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[340px_1fr]">
      <form onSubmit={submitVault} className="h-fit rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">添加回忆</p>
        <Input className="mt-5" value={vaultTitle} onChange={(event) => setVaultTitle(event.target.value)} placeholder="标题" required />
        <Textarea className="mt-4" value={vaultContent} onChange={(event) => setVaultContent(event.target.value)} placeholder="写下这段只有你们懂的事" required />
        <Input className="mt-4" type="date" value={vaultDate} onChange={(event) => setVaultDate(event.target.value)} />
        <Input className="mt-4" type="file" accept="image/*" multiple onChange={(event) => onPhotoChange(event.target.files)} />
        <p className="mt-2 text-xs text-[#8D6E63]">图片会在浏览器侧压缩到 500KB 内再保存。</p>
        {vaultPhotos.length ? <p className="mt-3 text-sm text-[#315D55]">已选择 {vaultPhotos.length} 张图片</p> : null}
        <Button className="mt-5 w-full" type="submit">保存回忆</Button>
      </form>

      <div className="columns-1 gap-5 md:columns-2">
        {vault.map((item) => (
          <article key={item.id} className="mb-5 break-inside-avoid rounded-2xl bg-white p-5 shadow-soft">
            {item.photos[0] ? <img className="mb-4 aspect-[4/3] w-full rounded-2xl object-cover" src={photoUrl(item.photos[0])} alt={item.title} /> : null}
            <p className="text-xs font-semibold text-[#8D6E63]">{item.memoryDate ? formatDate(item.memoryDate) : "某一天"} · {item.uploadedBy === "wife" ? "你上传" : "他上传"}</p>
            <h3 className="mt-2 text-xl font-bold">{item.title}</h3>
            <p className="mt-3 leading-7 text-[#6D4C41]">{item.content}</p>
            <Button className="mt-4" type="button" variant="secondary" onClick={() => deleteVault(item.id)}>删除</Button>
          </article>
        ))}
      </div>
    </div>
  );
}

function SettingsView({ dashboard }: { dashboard: WifeDashboardResult | null }) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">隐私底线</p>
        <h3 className="mt-2 text-2xl font-bold">你的聊天内容不会给他看</h3>
        <p className="mt-3 leading-7 text-[#6D4C41]">老公端只看到情绪概况和必要提醒。严重低落时，也只提醒他给你打电话，不带聊天原文。</p>
      </section>
      <section className="rounded-2xl bg-white p-6 shadow-soft">
        <p className="text-sm font-semibold text-coral">通知</p>
        <div className="mt-4 space-y-3">
          {dashboard?.notifications.length ? dashboard.notifications.map((item) => (
            <p key={item.id} className="rounded-2xl bg-[#FFF8F3] px-4 py-3 text-sm leading-6">{item.message || item.taskType}</p>
          )) : <p className="text-sm text-[#8D6E63]">暂无通知。</p>}
        </div>
      </section>
    </div>
  );
}

function MessageBubble({
  message,
  onFeedback
}: {
  message: LocalMessage;
  onFeedback: (messageId: string, feedback: 1 | -1, reason?: string) => void;
}) {
  const isWife = message.sender === "wife";
  const parts = message.sender === "persona" ? message.content.split(/\n---\n/g).filter(Boolean) : [message.content];
  const visibleParts = parts.length ? parts : [message.pending ? "正在输入..." : ""];

  return (
    <div className={`flex ${isWife ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[86%] ${isWife ? "items-end" : "items-start"} flex flex-col gap-2 md:max-w-[68%]`}>
        {visibleParts.map((part, index) => (
          <div key={`${message.id}-${index}`} className={`rounded-2xl px-4 py-3 text-sm leading-7 shadow-sm ${isWife ? "rounded-br-md bg-coral text-white" : "rounded-bl-md bg-white text-coffee"}`}>
            {part || (message.pending ? "正在输入..." : "")}
          </div>
        ))}
        {!isWife && !message.pending ? (
          <div className="flex flex-wrap gap-2 text-xs">
            <button className="rounded-full bg-white px-3 py-1 text-[#3F6B63]" onClick={() => onFeedback(message.id, 1)}>👍</button>
            {feedbackReasons.map(([reason, label]) => (
              <button key={reason} className="rounded-full bg-white px-3 py-1 text-[#8D6E63]" onClick={() => onFeedback(message.id, -1, reason)}>👎 {label}</button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}

function photoUrl(value: string) {
  return value.startsWith("/uploads/") ? `${API_BASE_URL}${value}` : value;
}

async function compressImage(file: File): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const canvas = document.createElement("canvas");
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    return dataUrl;
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  for (const quality of [0.82, 0.72, 0.62, 0.52, 0.42]) {
    const result = canvas.toDataURL("image/jpeg", quality);
    if (result.length <= 680000) {
      return result;
    }
  }
  return canvas.toDataURL("image/jpeg", 0.36);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
