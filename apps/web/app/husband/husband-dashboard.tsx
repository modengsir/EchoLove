"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  apiRequest,
  DiaryTimelineResult,
  HusbandDashboardResult,
  QuestionnaireResult,
  SaveQuestionnaireResult
} from "../../lib/api";
import { questionnaireQuestions, questionnaireSteps } from "../../configs/questionnaire";
import type { QuestionConfig } from "../../configs/questionnaire";
import { useAuthStore } from "../../stores/auth-store";
import { Button, ButtonLink } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";

type Answers = Record<string, unknown>;
type PromiseAnswer = { content: string; valid_until: string; status?: "active" | "expired" };
type AnniversaryAnswer = { label: string; date: string };
type HusbandView = "dashboard" | "questionnaire";

const STORAGE_KEY = "echolove.questionnaire";
const diaryTagOptions = ["写代码", "调模型", "改Bug", "开会", "上线", "客户沟通"];

export function HusbandDashboard() {
  const router = useRouter();
  const { hydrate, hydrated, token, user, clear } = useAuthStore();
  const [view, setView] = useState<HusbandView>("dashboard");
  const [dashboard, setDashboard] = useState<HusbandDashboardResult | null>(null);
  const [timeline, setTimeline] = useState<DiaryTimelineResult | null>(null);
  const [dashboardNotice, setDashboardNotice] = useState("");
  const [missContext, setMissContext] = useState("");
  const [diaryTags, setDiaryTags] = useState<string[]>(["写代码"]);
  const [diaryContent, setDiaryContent] = useState("");
  const [overtimeHours, setOvertimeHours] = useState(1);

  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [completeness, setCompleteness] = useState(0);

  const currentQuestions = useMemo(() => questionnaireQuestions.filter((question) => question.step === step), [step]);
  const inviteLink = useMemo(() => {
    if (typeof window === "undefined" || !inviteCode) {
      return "";
    }
    return `${window.location.origin}/invite?code=${inviteCode}`;
  }, [inviteCode]);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    if (!token || user?.role !== "husband") {
      router.push("/login");
      return;
    }
    void loadAll();
  }, [hydrated, token, user?.role, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(answers));
    }
  }, [answers]);

  async function loadAll() {
    await Promise.all([loadDashboard(), loadQuestionnaire(), loadTimeline()]);
  }

  async function loadDashboard() {
    if (!token) {
      return;
    }
    try {
      setDashboard(await apiRequest<HusbandDashboardResult>("/dashboard/husband", { token }));
    } catch (err) {
      setDashboardNotice(err instanceof Error ? err.message : "仪表盘加载失败");
    }
  }

  async function loadTimeline() {
    if (!token) {
      return;
    }
    try {
      setTimeline(await apiRequest<DiaryTimelineResult>("/diary/timeline?take=5", { token }));
    } catch {
      setTimeline(null);
    }
  }

  async function loadQuestionnaire() {
    if (!token) {
      return;
    }
    const server = await apiRequest<QuestionnaireResult>("/persona/questionnaire", { token });
    const local = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    const localAnswers = local ? (JSON.parse(local) as Answers) : {};
    const merged = { ...server.answers, ...localAnswers };
    setAnswers(merged);
    setCompleteness(server.completeness || completionFromAnswers(merged));
    setInviteCode(server.inviteCode);
  }

  function setValue(field: string, value: unknown) {
    setAnswers((current) => ({ ...current, [field]: value }));
  }

  async function sendMissYou() {
    if (!token) {
      return;
    }
    setDashboardNotice("");
    try {
      await apiRequest("/miss-you", {
        method: "POST",
        token,
        body: { contextNote: missContext }
      });
      setMissContext("");
      setDashboardNotice("已经替你把“想你了”递过去。");
      await loadDashboard();
    } catch (err) {
      setDashboardNotice(err instanceof Error ? err.message : "发送失败");
    }
  }

  async function submitDiary(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || !diaryContent.trim()) {
      return;
    }
    setDashboardNotice("");
    try {
      await apiRequest("/diary", {
        method: "POST",
        token,
        body: {
          workTags: diaryTags,
          rawContent: diaryContent,
          overtimeHours
        }
      });
      setDiaryContent("");
      setDashboardNotice("日记已保存，正在转译成她听得懂的话。");
      await Promise.all([loadDashboard(), loadTimeline()]);
    } catch (err) {
      setDashboardNotice(err instanceof Error ? err.message : "日记保存失败");
    }
  }

  async function saveDraft(completed = false) {
    if (!token) {
      return null;
    }
    setSaving(true);
    setNotice("");
    try {
      const data = await apiRequest<SaveQuestionnaireResult>("/persona/questionnaire", {
        method: "POST",
        token,
        body: { answers, completed }
      });
      setCompleteness(data.completeness);
      setInviteCode(data.inviteCode);
      setNotice(completed ? "搞定。你写下的每一个字，都会变成她孤单时刻的回声。" : "草稿已保存。");
      await loadDashboard();
      return data;
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "保存失败");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function nextStep() {
    const error = validateQuestions(currentQuestions, answers);
    if (error) {
      setNotice(error);
      return;
    }
    await saveDraft(false);
    setStep((current) => Math.min(questionnaireSteps.length - 1, current + 1));
  }

  async function complete(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = validateQuestions(questionnaireQuestions, answers);
    if (error) {
      setNotice(error);
      return;
    }
    await saveDraft(true);
  }

  async function copyInvite() {
    if (!inviteLink) {
      return;
    }
    await navigator.clipboard.writeText(inviteLink);
    setNotice("邀请链接已复制。");
    setDashboardNotice("邀请链接已复制。");
  }

  if (!hydrated || !user) {
    return <main className="min-h-screen bg-cream px-6 py-10 text-coffee" />;
  }

  return (
    <main className="min-h-screen bg-cream text-coffee">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <header className="flex flex-col gap-4 border-b border-[#EED4C8] pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-coral">EchoLove</p>
            <h1 className="mt-2 text-3xl font-bold">老公端</h1>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant={view === "dashboard" ? "primary" : "secondary"} onClick={() => setView("dashboard")}>
              仪表盘
            </Button>
            <Button type="button" variant={view === "questionnaire" ? "primary" : "secondary"} onClick={() => setView("questionnaire")}>
              人格问卷
            </Button>
            <ButtonLink href="/" variant="secondary">首页</ButtonLink>
            <Button
              variant="ghost"
              onClick={() => {
                clear();
                router.push("/");
              }}
            >
              退出
            </Button>
          </div>
        </header>

        {view === "dashboard" ? (
          <DashboardView
            dashboard={dashboard}
            timeline={timeline}
            inviteLink={inviteLink}
            notice={dashboardNotice}
            missContext={missContext}
            diaryTags={diaryTags}
            diaryContent={diaryContent}
            overtimeHours={overtimeHours}
            setMissContext={setMissContext}
            setDiaryContent={setDiaryContent}
            setOvertimeHours={setOvertimeHours}
            setDiaryTags={setDiaryTags}
            sendMissYou={sendMissYou}
            submitDiary={submitDiary}
            copyInvite={copyInvite}
            openQuestionnaire={() => setView("questionnaire")}
          />
        ) : (
          <QuestionnaireView
            answers={answers}
            step={step}
            currentQuestions={currentQuestions}
            inviteLink={inviteLink}
            completeness={Math.max(completeness, completionFromAnswers(answers))}
            notice={notice}
            saving={saving}
            setValue={setValue}
            setStep={setStep}
            saveDraft={saveDraft}
            nextStep={nextStep}
            complete={complete}
            copyInvite={copyInvite}
          />
        )}
      </div>
    </main>
  );
}

function DashboardView({
  dashboard,
  timeline,
  inviteLink,
  notice,
  missContext,
  diaryTags,
  diaryContent,
  overtimeHours,
  setMissContext,
  setDiaryContent,
  setOvertimeHours,
  setDiaryTags,
  sendMissYou,
  submitDiary,
  copyInvite,
  openQuestionnaire
}: {
  dashboard: HusbandDashboardResult | null;
  timeline: DiaryTimelineResult | null;
  inviteLink: string;
  notice: string;
  missContext: string;
  diaryTags: string[];
  diaryContent: string;
  overtimeHours: number;
  setMissContext: (value: string) => void;
  setDiaryContent: (value: string) => void;
  setOvertimeHours: (value: number) => void;
  setDiaryTags: (value: string[]) => void;
  sendMissYou: () => void;
  submitDiary: (event: FormEvent<HTMLFormElement>) => void;
  copyInvite: () => void;
  openQuestionnaire: () => void;
}) {
  const completeness = dashboard?.personaCompleteness || 0;
  return (
    <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-soft">
            <p className="text-sm font-semibold text-coral">她今日情绪</p>
            <h2 className="mt-3 text-2xl font-bold">{dashboard?.todayEmotion ? dashboard.todayEmotion.dominantMode : "还没有概况"}</h2>
            <p className="mt-3 leading-7 text-[#6D4C41]">
              {dashboard?.todayEmotion?.summary || "这里永远只展示情绪概况，聊天内容你看不到。"}
            </p>
            <p className="mt-4 rounded-2xl bg-[#FFF3EC] px-4 py-3 text-sm text-[#795548]">仅情绪概况，聊天内容你看不到。</p>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-soft">
            <p className="text-sm font-semibold text-coral">人格完成度</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F6DCD0]">
              <div className="h-full rounded-full bg-coral" style={{ width: `${completeness}%` }} />
            </div>
            <p className="mt-3 text-3xl font-bold">{completeness}%</p>
            {completeness < 60 ? (
              <Button className="mt-4" variant="secondary" onClick={openQuestionnaire}>继续补填</Button>
            ) : null}
          </section>
        </div>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-coral">想你了</p>
              <h2 className="mt-2 text-2xl font-bold">30 秒把惦记递过去</h2>
            </div>
            <Button onClick={sendMissYou}>发送想你了</Button>
          </div>
          <Input className="mt-5" value={missContext} onChange={(event) => setMissContext(event.target.value)} placeholder="刚开完会 / 地铁上 / 想到她爱吃的那家店" />
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">30秒拼搏日记</p>
          <form onSubmit={submitDiary} className="mt-5 space-y-5">
            <div className="flex flex-wrap gap-2">
              {diaryTagOptions.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setDiaryTags(diaryTags.includes(tag) ? diaryTags.filter((item) => item !== tag) : [...diaryTags, tag])}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ${diaryTags.includes(tag) ? "bg-coral text-white" : "bg-[#FFF3EC] text-[#795548]"}`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <Textarea value={diaryContent} onChange={(event) => setDiaryContent(event.target.value)} placeholder="比如：调通了 RAG 检索链路，终于能稳定找回正确记忆了。" />
            <label className="block text-sm font-semibold">
              加班 {overtimeHours} 小时
              <input className="mt-3 w-full accent-[#FF8A65]" type="range" min={0} max={12} step={0.5} value={overtimeHours} onChange={(event) => setOvertimeHours(Number(event.target.value))} />
            </label>
            <Button type="submit">保存日记</Button>
          </form>
        </section>

        {notice ? <p className="rounded-2xl bg-[#EEF6F3] px-4 py-3 text-sm text-[#315D55]">{notice}</p> : null}

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">拼搏记录</p>
          <div className="mt-4 space-y-3">
            {timeline?.items.length ? timeline.items.map((item) => (
              <article key={item.id} className="rounded-2xl bg-[#FFF8F3] p-4">
                <p className="text-xs font-semibold text-[#8D6E63]">{formatDate(item.diaryDate)} · 加班 {item.overtimeHours}h</p>
                <p className="mt-2 leading-7">{item.translatedContent || item.rawContent}</p>
              </article>
            )) : <p className="text-sm text-[#8D6E63]">还没有日记。</p>}
          </div>
        </section>
      </div>

      <aside className="space-y-6">
        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">邀请链接</p>
          <p className="mt-3 break-all text-sm leading-6 text-[#6D4C41]">{inviteLink || "完成问卷后生成邀请链接"}</p>
          {inviteLink ? <Button className="mt-4 w-full" variant="secondary" onClick={copyInvite}>复制邀请链接</Button> : null}
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">累计</p>
          <p className="mt-3 text-3xl font-bold">奋斗 {dashboard?.diaryStats.totalDays || 0} 天</p>
          <p className="mt-2 text-[#6D4C41]">熬夜 {dashboard?.diaryStats.totalOvertimeHours || 0} 小时</p>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">承诺提醒</p>
          <div className="mt-4 space-y-3">
            {dashboard?.promiseReminders.length ? dashboard.promiseReminders.map((item) => (
              <p key={`${item.content}-${item.validUntil}`} className="rounded-2xl bg-[#FFF3EC] px-4 py-3 text-sm leading-6">
                {item.content} · {item.expired ? "已到期" : "即将到期"}
              </p>
            )) : <p className="text-sm text-[#8D6E63]">暂无临期承诺。</p>}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">今日待办</p>
          <div className="mt-4 space-y-3">
            {dashboard?.notifications.length ? dashboard.notifications.map((item) => (
              <p key={item.id} className="rounded-2xl bg-[#FFF8F3] px-4 py-3 text-sm leading-6">{item.message || item.taskType}</p>
            )) : <p className="text-sm text-[#8D6E63]">暂无提醒。</p>}
          </div>
        </section>
      </aside>
    </section>
  );
}

function QuestionnaireView({
  answers,
  step,
  currentQuestions,
  inviteLink,
  completeness,
  notice,
  saving,
  setValue,
  setStep,
  nextStep,
  complete,
  copyInvite
}: {
  answers: Answers;
  step: number;
  currentQuestions: QuestionConfig[];
  inviteLink: string;
  completeness: number;
  notice: string;
  saving: boolean;
  setValue: (field: string, value: unknown) => void;
  setStep: (value: number | ((current: number) => number)) => void;
  saveDraft: (completed?: boolean) => Promise<SaveQuestionnaireResult | null>;
  nextStep: () => Promise<void>;
  complete: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  copyInvite: () => Promise<void>;
}) {
  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-5">
        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-[#3F6B63]">人格完成度</p>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#F6DCD0]">
            <div className="h-full rounded-full bg-coral" style={{ width: `${completionFromAnswers(answers)}%` }} />
          </div>
          <p className="mt-3 text-3xl font-bold">{completeness}%</p>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-soft">
          <p className="text-sm font-semibold text-coral">邀请链接</p>
          <p className="mt-3 break-all text-sm leading-6 text-[#6D4C41]">{inviteLink || "完成问卷后生成邀请链接"}</p>
          {inviteLink ? <Button className="mt-4 w-full" variant="secondary" onClick={copyInvite}>复制邀请链接</Button> : null}
        </section>
      </aside>

      <form onSubmit={complete} className="rounded-2xl bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-5 border-b border-[#F1D6CA] pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-coral">
              第 {step + 1} 步 · {questionnaireSteps[step]}
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              {step === 2 ? "接下来这几题，是这个分身存在的意义" : "用你的原话写，笨一点也没关系"}
            </h2>
          </div>
          <div className="flex gap-2">
            {questionnaireSteps.map((label, index) => (
              <button
                key={label}
                type="button"
                onClick={() => setStep(index)}
                className={`h-2.5 w-9 rounded-full transition ${index === step ? "bg-coral" : "bg-[#F1D6CA]"}`}
                aria-label={label}
              />
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {currentQuestions.map((question) => (
            <QuestionField key={question.id} question={question} answers={answers} setValue={setValue} />
          ))}
        </div>

        {notice ? <p className="mt-6 rounded-2xl bg-[#FFF3EC] px-4 py-3 text-sm text-[#795548]">{notice}</p> : null}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Button type="button" variant="secondary" disabled={step === 0 || saving} onClick={() => setStep((current) => current - 1)}>
            上一步
          </Button>
          {step < questionnaireSteps.length - 1 ? (
            <Button type="button" disabled={saving} onClick={nextStep}>
              {saving ? "保存中..." : "保存并下一步"}
            </Button>
          ) : (
            <Button type="submit" disabled={saving}>
              {saving ? "生成中..." : "完成并生成邀请链接"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}

function QuestionField({
  question,
  answers,
  setValue
}: {
  question: QuestionConfig;
  answers: Answers;
  setValue: (field: string, value: unknown) => void;
}) {
  return (
    <section className="border-b border-[#F7E4DC] pb-6 last:border-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold">{question.title}</h3>
          {question.subtitle ? <p className="mt-2 text-sm leading-6 text-[#8D6E63]">{question.subtitle}</p> : null}
        </div>
        {question.required ? <span className="rounded-full bg-[#FFF0E8] px-3 py-1 text-xs font-semibold text-coral">必填</span> : null}
      </div>
      <div className="mt-4">{renderQuestionInput(question, answers, setValue)}</div>
    </section>
  );
}

function renderQuestionInput(question: QuestionConfig, answers: Answers, setValue: (field: string, value: unknown) => void) {
  if (question.type === "single") {
    const value = stringValue(answers[question.field]);
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {question.options?.map((option) => (
          <button key={option} type="button" onClick={() => setValue(question.field, option)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${value === option ? "border-coral bg-[#FFF3EC] text-coral" : "border-[#F1D6CA] bg-white text-coffee"}`}>
            {option}
          </button>
        ))}
      </div>
    );
  }

  if (question.type === "multi") {
    const selected = stringArray(answers[question.field]);
    return (
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          {question.options?.map((option) => (
            <button key={option} type="button" onClick={() => toggleArray(question.field, option, answers, setValue)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${selected.includes(option) ? "border-coral bg-[#FFF3EC] text-coral" : "border-[#F1D6CA] bg-white text-coffee"}`}>
              {option}
            </button>
          ))}
        </div>
        <Input
          placeholder={question.customLabel || "自填一项后按回车"}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              const input = event.currentTarget;
              const value = input.value.trim();
              if (value) {
                setValue(question.field, [...selected, value]);
                input.value = "";
              }
            }
          }}
        />
      </div>
    );
  }

  if (question.type === "text") {
    return <Input value={stringValue(answers[question.field])} onChange={(event) => setValue(question.field, event.target.value)} placeholder={question.placeholder} />;
  }

  if (question.type === "textarea") {
    return <Textarea value={stringValue(answers[question.field])} onChange={(event) => setValue(question.field, event.target.value)} placeholder={question.placeholder} />;
  }

  if (question.type === "nicknames") {
    const selected = stringArray(answers.wife_nicknames);
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {question.options?.map((option) => (
            <button key={option} type="button" onClick={() => toggleArray("wife_nicknames", option, answers, setValue)} className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${selected.includes(option) ? "border-coral bg-[#FFF3EC] text-coral" : "border-[#F1D6CA] bg-white text-coffee"}`}>
              {option}
            </button>
          ))}
        </div>
        <Input
          placeholder="补一个你叫她的称呼，按回车添加"
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              const value = event.currentTarget.value.trim();
              if (value) {
                setValue("wife_nicknames", [...selected, value]);
                event.currentTarget.value = "";
              }
            }
          }}
        />
        <Input value={stringValue(answers.husband_nickname)} onChange={(event) => setValue("husband_nickname", event.target.value)} placeholder="她叫你什么？比如：老陈" />
      </div>
    );
  }

  if (question.type === "promises") {
    const promises = promiseArray(answers.promises);
    return (
      <div className="space-y-3">
        {promises.map((promise, index) => (
          <div key={index} className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
            <Input value={promise.content} onChange={(event) => updatePromise(index, { ...promise, content: event.target.value }, promises, setValue)} placeholder="承诺内容" />
            <Input type="date" value={promise.valid_until} onChange={(event) => updatePromise(index, { ...promise, valid_until: event.target.value }, promises, setValue)} />
            <Button type="button" variant="secondary" onClick={() => setValue("promises", promises.filter((_, itemIndex) => itemIndex !== index))}>删除</Button>
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => setValue("promises", [...promises, { content: "", valid_until: "" }])}>添加真实承诺</Button>
      </div>
    );
  }

  const anniversaries = anniversaryArray(answers.anniversary);
  return (
    <div className="space-y-3">
      {anniversaries.map((item, index) => (
        <div key={index} className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <Input value={item.label} onChange={(event) => updateAnniversary(index, { ...item, label: event.target.value }, anniversaries, setValue)} placeholder="生日 / 结婚纪念日 / 自定义" />
          <Input type="date" value={item.date} onChange={(event) => updateAnniversary(index, { ...item, date: event.target.value }, anniversaries, setValue)} />
          <Button type="button" variant="secondary" onClick={() => setValue("anniversary", anniversaries.filter((_, itemIndex) => itemIndex !== index))}>删除</Button>
        </div>
      ))}
      <Button type="button" variant="secondary" onClick={() => setValue("anniversary", [...anniversaries, { label: "", date: "" }])}>添加重要日子</Button>
    </div>
  );
}

function validateQuestions(questions: QuestionConfig[], answers: Answers): string | null {
  for (const question of questions) {
    if (!question.required) {
      continue;
    }
    const value = answers[question.field];
    if (question.type === "promises" && !promiseArray(value).some((item) => item.content && item.valid_until)) {
      return `${question.title} 需要至少写下一条真实承诺和期限。`;
    }
    if (question.type === "anniversaries" && !anniversaryArray(value).some((item) => item.label && item.date)) {
      return `${question.title} 需要至少添加一个日期。`;
    }
    if (Array.isArray(value) && value.length === 0) {
      return `${question.title} 还没有填写。`;
    }
    if (!Array.isArray(value) && !stringValue(value)) {
      return `${question.title} 还没有填写。`;
    }
    if (question.minLength && stringValue(value).length < question.minLength) {
      return `${question.title} 至少需要 ${question.minLength} 个字。`;
    }
  }
  return null;
}

function completionFromAnswers(answers: Answers) {
  const required = questionnaireQuestions.filter((question) => question.required);
  const filled = required.filter((question) => {
    const value = answers[question.field];
    if (question.type === "promises") {
      return promiseArray(value).some((item) => item.content && item.valid_until);
    }
    if (question.type === "anniversaries") {
      return anniversaryArray(value).some((item) => item.label && item.date);
    }
    if (Array.isArray(value)) {
      return value.length > 0;
    }
    return Boolean(stringValue(value));
  }).length;
  return Math.round((filled / required.length) * 100);
}

function toggleArray(field: string, option: string, answers: Answers, setValue: (field: string, value: unknown) => void) {
  const selected = stringArray(answers[field]);
  setValue(field, selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);
}

function updatePromise(index: number, value: PromiseAnswer, promises: PromiseAnswer[], setValue: (field: string, value: unknown) => void) {
  setValue("promises", promises.map((item, itemIndex) => (itemIndex === index ? value : item)));
}

function updateAnniversary(index: number, value: AnniversaryAnswer, anniversaries: AnniversaryAnswer[], setValue: (field: string, value: unknown) => void) {
  setValue("anniversary", anniversaries.map((item, itemIndex) => (itemIndex === index ? value : item)));
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function promiseArray(value: unknown): PromiseAnswer[] {
  return Array.isArray(value)
    ? value.map((item) => {
        const record = item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>) : {};
        return {
          content: typeof record.content === "string" ? record.content : "",
          valid_until: typeof record.valid_until === "string" ? record.valid_until : "",
          status: record.status === "expired" ? "expired" : "active"
        };
      })
    : [];
}

function anniversaryArray(value: unknown): AnniversaryAnswer[] {
  return Array.isArray(value)
    ? value.map((item) => {
        const record = item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>) : {};
        return {
          label: typeof record.label === "string" ? record.label : "",
          date: typeof record.date === "string" ? record.date : ""
        };
      })
    : [];
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("zh-CN", { month: "short", day: "numeric" });
}
