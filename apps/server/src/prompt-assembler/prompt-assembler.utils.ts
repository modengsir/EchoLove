import { EmotionMode } from "@prisma/client";
import { renderEmotionStrategyPrompt } from "../prompts/l5-emotion-strategy.prompt";
import { renderFactsPrompt } from "../prompts/l3-facts.prompt";
import { renderIdentityPrompt } from "../prompts/l1-identity.prompt";
import { renderMemoryPrompt } from "../prompts/l4-memory.prompt";
import { renderPersonaPrompt } from "../prompts/l2-persona.prompt";
import { renderRealtimePrompt } from "../prompts/l7-realtime.prompt";
import { renderSafetyPrompt } from "../prompts/l6-safety.prompt";
import {
  AssembledPrompt,
  EmotionRouteResult,
  PersonaPromptData,
  PROMPT_ENGINE_VERSION,
  PromptLayerResult,
  PromptRuntimeContext,
  RetrievedMemoryPromptItem
} from "../prompts/prompt-types";
import { joinSections } from "../prompts/prompt-render.utils";

type LayerFactory = () => string | null;

export function assemblePromptFromData(
  bindingId: string,
  data: PersonaPromptData,
  emotionResult: EmotionRouteResult,
  retrievedMemories: RetrievedMemoryPromptItem[],
  context: PromptRuntimeContext
): AssembledPrompt {
  const mode = emotionResult.mode || EmotionMode.chat;
  const layerFactories: Array<{ id: string; title: string; render: LayerFactory }> = [
    { id: "L1", title: "身份锚定", render: () => renderIdentityPrompt(data) },
    { id: "L2", title: "人格复刻", render: () => renderPersonaPrompt(data) },
    { id: "L3", title: "事实档案", render: () => renderFactsPrompt(data) },
    { id: "L4", title: "动态记忆", render: () => renderMemoryPrompt(retrievedMemories, data.emotionLogs) },
    { id: "L5", title: "情绪策略", render: () => renderEmotionStrategyPrompt(data, { ...emotionResult, mode }, context) },
    { id: "L6", title: "安全红线", render: () => renderSafetyPrompt(data) },
    { id: "L7", title: "实时情境", render: () => renderRealtimePrompt(data, context) }
  ];

  const layers: PromptLayerResult[] = layerFactories
    .map((layer) => ({
      id: layer.id,
      title: layer.title,
      content: layer.render()
    }))
    .filter((layer): layer is PromptLayerResult => Boolean(layer.content?.trim()));

  return {
    version: PROMPT_ENGINE_VERSION,
    systemPrompt: joinSections(layers.map((layer) => layer.content)),
    layers,
    log: {
      bindingId,
      mode,
      intensity: emotionResult.intensity,
      layerIds: layers.map((layer) => layer.id),
      memoryCount: Math.min(retrievedMemories.length, 5),
      factCount: data.facts.length,
      diaryCount: data.recentDiaries.length,
      hasMotivationQuote: Boolean(data.motivationQuote),
      hasActivePromises: data.promises.some((promise) => promise.status === "active")
    }
  };
}
