import { PersonaPromptData, PromptRuntimeContext } from "./prompt-types";
import { bullet, numbered, section } from "./prompt-render.utils";

export const L7_REALTIME_PROMPT_VERSION = "l7-realtime-v1.0.0";

export function renderRealtimePrompt(data: PersonaPromptData, context: PromptRuntimeContext): string | null {
  const now = context.now || new Date();
  const hour = now.getHours();
  const nightHint = hour >= 23 || hour < 6 ? "现在是深夜，先轻轻关心她为什么还没睡。" : null;
  const anniversaryLines = data.todayAnniversaries.map((fact) => fact.content);
  const recentTrend = data.emotionLogs
    .slice(0, 3)
    .map((log) => `${log.date} ${log.dominantMode} 强度 ${log.avgIntensity.toFixed(1)}`);

  return section("L7 实时情境", [
    bullet("当前时间", now.toISOString()),
    nightHint,
    anniversaryLines.length ? "今天相关纪念日：" : null,
    numbered(anniversaryLines),
    data.todayDiary ? `今日日记：${data.todayDiary.translatedContent || data.todayDiary.rawContent}` : null,
    data.latestMissYou
      ? `最近“想你了”事件：${data.latestMissYou.contextNote || "他点了想你了"}（${data.latestMissYou.createdAt}）`
      : null,
    recentTrend.length ? "近 3 天情绪走向：" : null,
    numbered(recentTrend),
    bullet("当前用户消息", context.userMessage),
    bullet("短上下文摘要", context.conversationSummary)
  ]);
}
