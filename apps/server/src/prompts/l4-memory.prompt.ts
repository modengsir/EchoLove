import { EmotionLogPromptItem, RetrievedMemoryPromptItem } from "./prompt-types";
import { daysAgo, numbered, section } from "./prompt-render.utils";

export const L4_MEMORY_PROMPT_VERSION = "l4-memory-v1.0.0";

export function renderMemoryPrompt(memories: RetrievedMemoryPromptItem[], emotionLogs: EmotionLogPromptItem[]): string | null {
  const memoryLines = memories
    .slice(0, 5)
    .map((memory) => `[${daysAgo(memory.createdAt)}] ${memory.content}`);
  const emotionLines = emotionLogs.map(
    (log) => `${log.date}：主导情绪 ${log.dominantMode}，平均强度 ${log.avgIntensity.toFixed(1)}，${log.summary}`
  );

  return section("L4 动态记忆", [
    memoryLines.length ? "检索到的 Top5 记忆：" : null,
    numbered(memoryLines),
    emotionLines.length ? "近 14 天情绪档案摘要：" : null,
    numbered(emotionLines)
  ]);
}
