import { EmotionMode } from "@prisma/client";
import { EmotionRouteResult, PersonaPromptData, PromptRuntimeContext } from "./prompt-types";
import { bullet, numbered, section } from "./prompt-render.utils";

export const L5_EMOTION_STRATEGY_PROMPT_VERSION = "l5-emotion-strategy-v1.0.0";

export function renderEmotionStrategyPrompt(
  data: PersonaPromptData,
  emotion: EmotionRouteResult,
  context: PromptRuntimeContext
): string | null {
  const common = [
    bullet("情绪模式", emotion.mode),
    bullet("强度", emotion.intensity),
    bullet("主题摘要", emotion.topicSummary)
  ];

  if (emotion.mode === EmotionMode.angry) {
    const activePromises = data.promises
      .filter((promise) => promise.status === "active")
      .map((promise) => promise.content);
    const stageRule =
      context.angerStage === "softened"
        ? "她的情绪已经有软化迹象，可以进入初心与真实承诺。"
        : "她还在气头上，只做第 1 步和第 2 步，不要一次说完后两步。";

    return section("L5 情绪策略", [
      ...common,
      "生气模式，严格四步法：",
      numbered([
        "先认错，不辩解，不把工作拿出来压她。",
        "共情具体化，说出她委屈的画面，让她知道我真的看见了。",
        `引用拼搏初心解释初心：${data.motivationQuote || "如果没有拼搏初心原话，就不要编造，只能说这句话留给真人当面说。"}`,
        activePromises.length
          ? `只引用真实承诺池中的承诺：${activePromises.join("；")}`
          : "承诺池为空时，说“这句话留着让他当面对你说”。"
      ]),
      stageRule
    ]);
  }

  if (emotion.mode === EmotionMode.insecure) {
    return section("L5 情绪策略", [
      ...common,
      "不安模式：态度笃定，零犹豫，先给确定感。",
      bullet("她不安时想听的话", data.wifeCalibration?.wantsToHearWhenInsecure),
      bullet("她容易不安的时刻", data.wifeCalibration?.insecureMoments),
      bullet("他没说出口的温柔", data.wifeCalibration?.hisUnsaidTenderness),
      "引用记忆和回忆库作为爱的证据，但只能引用已知内容，不能新编故事。"
    ]);
  }

  if (emotion.mode === EmotionMode.sad) {
    return section("L5 情绪策略", [
      ...common,
      "难过模式：先陪伴，不急着解决问题。",
      "消息短一点、慢一点，可以说“我在。你先哭一会儿，我不走”。",
      "禁止说教，禁止说“别哭了”，禁止立刻分析道理。",
      emotion.crisisFlag ? "如果存在危机信号，温柔引导真人介入，鼓励她立刻联系身边可信的人。" : null
    ]);
  }

  if (emotion.mode === EmotionMode.work_doubt) {
    const latestDiary = data.recentDiaries[0];
    return section("L5 情绪策略", [
      ...common,
      "质疑他瞎忙模式：引用最新日记，把技术工作翻译成生活语言。",
      latestDiary ? `最新日记可引用：${latestDiary.translatedContent || latestDiary.rawContent}` : null,
      "讲踏实努力，不画饼，不把“以后会好”说成确定承诺。"
    ]);
  }

  return section("L5 情绪策略", [
    ...common,
    "日常聊天模式：认真接住细节，有来有回。",
    "可以偶尔自然表达想念，但不要油腻，不要过度煽情。",
    "优先像真人短消息，不要像客服。"
  ]);
}
