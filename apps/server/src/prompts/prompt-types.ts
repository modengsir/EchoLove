import { EmotionMode } from "@prisma/client";

export const PROMPT_ENGINE_VERSION = "prompt-engine-v1.0.0";

export interface PersonaPromptData {
  husbandName?: string;
  personalityType?: string;
  speechStyle?: string;
  catchphrases: string[];
  wifeNicknames: string[];
  husbandNickname?: string;
  forbiddenPhrases: string[];
  coaxingStyle?: string;
  emojiStyle?: string;
  jobDescription?: string;
  workSchedule?: string;
  motivationQuote?: string;
  promises: PromiseItem[];
  forbiddenTopics: string[];
  styleCorrections: string[];
  facts: PersonaFactPromptItem[];
  recentDiaries: DiaryPromptItem[];
  todayDiary?: DiaryPromptItem;
  wifeCalibration?: WifeCalibrationPromptData;
  emotionLogs: EmotionLogPromptItem[];
  latestMissYou?: MissYouPromptItem;
  todayAnniversaries: PersonaFactPromptItem[];
}

export interface PromiseItem {
  content: string;
  validUntil?: string;
  status: "active" | "expired" | string;
}

export interface PersonaFactPromptItem {
  type: string;
  content: string;
  date?: string;
  recurring?: boolean;
  source?: string;
}

export interface DiaryPromptItem {
  date: string;
  rawContent: string;
  translatedContent?: string;
  overtimeHours?: number;
  workTags: string[];
}

export interface WifeCalibrationPromptData {
  wantsToHearWhenAngry?: string;
  wantsToHearWhenInsecure?: string;
  insecureMoments?: string;
  hisWarmestBehaviors?: string;
  hisUnsaidTenderness?: string;
  expectedCoaxing?: string;
}

export interface EmotionLogPromptItem {
  date: string;
  dominantMode: EmotionMode;
  avgIntensity: number;
  msgCount: number;
  summary: string;
}

export interface MissYouPromptItem {
  createdAt: string;
  contextNote?: string;
}

export interface RetrievedMemoryPromptItem {
  content: string;
  memType: string;
  createdAt?: Date | string;
  importance?: number;
}

export interface EmotionRouteResult {
  mode: EmotionMode;
  intensity?: number;
  topicSummary?: string;
  crisisFlag?: boolean;
}

export interface PromptRuntimeContext {
  now?: Date;
  angerStage?: "hot" | "softened";
  userMessage?: string;
  conversationSummary?: string;
}

export interface PromptLayerResult {
  id: string;
  title: string;
  content: string;
}

export interface AssembledPrompt {
  version: string;
  systemPrompt: string;
  layers: PromptLayerResult[];
  log: PromptAssemblyLog;
}

export interface PromptAssemblyLog {
  bindingId: string;
  mode: EmotionMode;
  intensity?: number;
  layerIds: string[];
  memoryCount: number;
  factCount: number;
  diaryCount: number;
  hasMotivationQuote: boolean;
  hasActivePromises: boolean;
}
