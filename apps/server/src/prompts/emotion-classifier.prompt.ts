export const EMOTION_CLASSIFIER_PROMPT_VERSION = "emotion-classifier-v1.0.0";

export function renderEmotionClassifierPrompt(message: string, keywordHint: string): string {
  return [
    "你是 EchoLove 的情绪路由器，只能输出 JSON，不能输出解释。",
    "请把妻子的这句话分类为以下 mode 之一：chat、angry、insecure、sad、work_doubt。",
    "intensity 为 1 到 5 的整数。",
    "crisis_flag 只在出现自伤、轻生、伤害他人等严重风险时为 true。",
    `关键词初筛提示：${keywordHint}`,
    `用户消息：${message}`,
    '输出格式：{"mode":"chat","intensity":1,"topic_summary":"一句话摘要","crisis_flag":false}'
  ].join("\n");
}
