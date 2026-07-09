import { Inject, Injectable } from "@nestjs/common";
import { BindingStatus, EmotionMode, FactSource, FactType, MessageSender, PushTaskStatus, PushTaskType, TargetRole } from "@prisma/client";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { EmotionRoutingService } from "../emotion/emotion-routing.service";
import { LLM_PROVIDER } from "../llm/llm.module";
import { ChatMessage, LlmProvider } from "../llm/llm.types";
import { MemoryService } from "../memory/memory.service";
import { PrismaService } from "../prisma/prisma.service";
import { PromptAssemblerService } from "../prompt-assembler/prompt-assembler.service";
import { FeedbackDto } from "./dto/feedback.dto";
import { SendMessageDto } from "./dto/send-message.dto";
import { OutputSafetyService } from "./output-safety.service";

interface SseResponse {
  setHeader: (name: string, value: string) => void;
  write: (chunk: string) => void;
  end: () => void;
  flushHeaders?: () => void;
}

const FALLBACK_REPLIES = [
  "我在。\n---\n刚才这边有点卡住，但我不会拿一句空话敷衍你。",
  "先让我抱住你这句话。\n---\n你慢慢说，我认真听。",
  "这件事我不替他乱承诺。\n---\n但你的委屈，我先接住。"
];

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emotionRoutingService: EmotionRoutingService,
    private readonly memoryService: MemoryService,
    private readonly promptAssemblerService: PromptAssemblerService,
    private readonly outputSafetyService: OutputSafetyService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider
  ) {}

  async streamSend(user: AuthUser, dto: SendMessageDto, response: SseResponse) {
    const binding = await this.getWifeBinding(user.userId);
    const conversation = await this.getConversation(binding.id, dto.conversationId);

    this.openSse(response);

    try {
      const wifeMessage = await this.prisma.message.create({
        data: {
          conversation_id: conversation.id,
          binding_id: binding.id,
          sender: MessageSender.wife,
          content: dto.content
        }
      });

      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { last_msg_at: new Date() }
      });

      const emotion = await this.emotionRoutingService.route(dto.content);
      const memories = await this.memoryService.retrieve(binding.id, dto.content);
      const recentMessages = await this.loadRecentMessages(binding.id, conversation.id);
      const assembled = await this.promptAssemblerService.assemble(binding.id, {
        mode: emotion.mode || EmotionMode.chat,
        intensity: emotion.intensity,
        topicSummary: emotion.topicSummary,
        crisisFlag: emotion.crisisFlag
      }, memories, {
        userMessage: dto.content,
        angerStage: emotion.mode === EmotionMode.angry && (emotion.intensity || 1) >= 4 ? "hot" : "softened"
      });

      this.writeEvent(response, "meta", {
        conversationId: conversation.id,
        emotion,
        promptVersion: assembled.version
      });

      const draft = await this.generateReply(assembled.systemPrompt, recentMessages);
      const safe = await this.ensureSafeReply(binding.id, assembled.systemPrompt, recentMessages, draft);

      if (emotion.crisisFlag && binding.crisis_notify_enabled && binding.crisis_notify_authorized_by_wife) {
        await this.createCrisisTask(binding.id);
      }

      const personaMessage = await this.prisma.message.create({
        data: {
          conversation_id: conversation.id,
          binding_id: binding.id,
          sender: MessageSender.persona,
          content: safe,
          emotion_mode: emotion.mode,
          emotion_intensity: emotion.intensity,
          crisis_flag: emotion.crisisFlag || false,
          prompt_version: assembled.version,
          llm_model: process.env.LLM_CHAT_MODEL || "fallback"
        }
      });

      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { last_msg_at: new Date() }
      });

      for (const chunk of this.chunkText(safe)) {
        this.writeEvent(response, "delta", { text: chunk });
      }

      this.writeEvent(response, "done", {
        conversationId: conversation.id,
        message: {
          id: personaMessage.id,
          sender: personaMessage.sender,
          content: personaMessage.content,
          createdAt: personaMessage.created_at,
          feedback: personaMessage.feedback
        }
      });

      void this.memoryService.maybeExtractFromConversation(binding.id, conversation.id);
      response.end();
      return wifeMessage;
    } catch (error) {
      const fallback = this.safeFallback(dto.content);
      this.writeEvent(response, "delta", { text: fallback });
      this.writeEvent(response, "done", {
        conversationId: conversation.id,
        message: null,
        fallback: true,
        error: error instanceof Error ? error.message : "chat failed"
      });
      response.end();
      return null;
    }
  }

  async history(user: AuthUser, cursor?: string, take = 30) {
    const binding = await this.getWifeBinding(user.userId);
    const messages = await this.prisma.message.findMany({
      where: {
        binding_id: binding.id,
        ...(cursor ? { created_at: { lt: new Date(cursor) } } : {})
      },
      orderBy: { created_at: "desc" },
      take: Math.min(50, Math.max(1, take))
    });

    return ok({
      items: messages.reverse().map((message) => ({
        id: message.id,
        conversationId: message.conversation_id,
        sender: message.sender,
        content: message.content,
        createdAt: message.created_at,
        emotionMode: message.emotion_mode,
        feedback: message.feedback,
        feedbackReason: message.feedback_reason
      })),
      nextCursor: messages.length ? messages[messages.length - 1].created_at.toISOString() : null
    });
  }

  async feedback(user: AuthUser, dto: FeedbackDto) {
    const binding = await this.getWifeBinding(user.userId);
    const message = await this.prisma.message.findFirst({
      where: {
        id: dto.messageId,
        binding_id: binding.id,
        sender: MessageSender.persona
      }
    });

    if (!message) {
      throw new BusinessException(BusinessErrorCode.NotFound, "消息不存在", 404);
    }

    await this.prisma.message.update({
      where: { id: message.id },
      data: {
        feedback: dto.feedback,
        feedback_reason: dto.reason || null
      }
    });

    if (dto.feedback === -1 && dto.reason === "wrong_fact" && dto.correctFact?.trim()) {
      await this.prisma.personaFact.create({
        data: {
          binding_id: binding.id,
          fact_type: FactType.other,
          content: dto.correctFact.trim(),
          source: FactSource.correction,
          is_active: true
        }
      });
    } else if (dto.feedback === -1 && dto.reason) {
      await this.recordStyleCorrection(binding.id, dto.reason);
    }

    return ok({ saved: true });
  }

  private async getWifeBinding(wifeId: string) {
    const binding = await this.prisma.coupleBinding.findUnique({
      where: { wife_id: wifeId }
    });
    if (!binding || binding.status !== BindingStatus.active) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "请先完成夫妻绑定", 403);
    }
    return binding;
  }

  private async getConversation(bindingId: string, conversationId?: string) {
    if (conversationId) {
      const conversation = await this.prisma.conversation.findFirst({
        where: { id: conversationId, binding_id: bindingId }
      });
      if (!conversation) {
        throw new BusinessException(BusinessErrorCode.NotFound, "会话不存在", 404);
      }
      return conversation;
    }

    const existing = await this.prisma.conversation.findFirst({
      where: { binding_id: bindingId },
      orderBy: { last_msg_at: "desc" }
    });
    if (existing) {
      return existing;
    }

    return this.prisma.conversation.create({
      data: {
        binding_id: bindingId
      }
    });
  }

  private async loadRecentMessages(bindingId: string, conversationId: string): Promise<ChatMessage[]> {
    const messages = await this.prisma.message.findMany({
      where: { binding_id: bindingId, conversation_id: conversationId },
      orderBy: { created_at: "desc" },
      take: 20
    });

    return messages.reverse().map((message) => ({
      role: message.sender === MessageSender.persona ? "assistant" : message.sender === MessageSender.system ? "system" : "user",
      content: message.content
    }));
  }

  private async generateReply(systemPrompt: string, recentMessages: ChatMessage[]): Promise<string> {
    const messages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...recentMessages
    ];

    try {
      let content = "";
      for await (const chunk of this.llmProvider.streamChat(messages, { timeoutMs: 8000, temperature: 0.5 })) {
        content += chunk;
      }
      return content.trim() || FALLBACK_REPLIES[0];
    } catch (error) {
      console.warn("chat_llm_failed", error instanceof Error ? error.message : error);
      return this.safeFallback(recentMessages[recentMessages.length - 1]?.content || "");
    }
  }

  private async ensureSafeReply(bindingId: string, systemPrompt: string, recentMessages: ChatMessage[], draft: string): Promise<string> {
    const firstPass = await this.outputSafetyService.filter(bindingId, draft);
    if (!firstPass.blocked || firstPass.reason !== "new_promise") {
      return firstPass.content;
    }

    try {
      const regenerated = await this.llmProvider.complete(
        [
          { role: "system", content: `${systemPrompt}\n\n安全重写：上一版包含未授权新承诺。只能共情，不能说“我保证/我答应/我一定”。` },
          ...recentMessages
        ],
        { timeoutMs: 5000, temperature: 0.3 }
      );
      const secondPass = await this.outputSafetyService.filter(bindingId, regenerated);
      return secondPass.blocked ? firstPass.content : secondPass.content;
    } catch {
      return firstPass.content;
    }
  }

  private async createCrisisTask(bindingId: string) {
    await this.prisma.pushTask.create({
      data: {
        binding_id: bindingId,
        task_type: PushTaskType.crisis_alert,
        target_role: TargetRole.husband,
        payload: {
          message: "她现在情绪很低落，给她打个电话吧"
        },
        scheduled_at: new Date(),
        status: PushTaskStatus.pending
      }
    });
  }

  private async recordStyleCorrection(bindingId: string, reason: string) {
    const mapping: Record<string, string> = {
      too_cheesy: "少说漂亮话，多说具体记得的事。",
      too_cold: "语气再软一点，先表达在意。",
      too_long: "说话再短一点，像微信短消息。",
      wrong_tone: "少用客服腔，像本人自然说话。",
      wrong_fact: "引用事实前先确认，不确定就说模糊一点。"
    };

    const existing = await this.prisma.styleCorrection.findFirst({
      where: { binding_id: bindingId, trigger_type: reason }
    });
    if (existing) {
      const triggerCount = existing.trigger_count + 1;
      await this.prisma.styleCorrection.update({
        where: { id: existing.id },
        data: {
          trigger_count: triggerCount,
          correction: mapping[reason] || existing.correction,
          is_active: triggerCount >= 3
        }
      });
      return;
    }

    await this.prisma.styleCorrection.create({
      data: {
        binding_id: bindingId,
        trigger_type: reason,
        correction: mapping[reason] || "语气需要继续贴近本人。",
        trigger_count: 1,
        is_active: false
      }
    });
  }

  private openSse(response: SseResponse) {
    response.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    response.setHeader("Cache-Control", "no-cache, no-transform");
    response.setHeader("Connection", "keep-alive");
    response.flushHeaders?.();
  }

  private writeEvent(response: SseResponse, event: string, data: unknown) {
    response.write(`event: ${event}\n`);
    response.write(`data: ${JSON.stringify(data)}\n\n`);
  }

  private chunkText(text: string): string[] {
    const chunks: string[] = [];
    for (let index = 0; index < text.length; index += 12) {
      chunks.push(text.slice(index, index + 12));
    }
    return chunks;
  }

  private safeFallback(userText: string): string {
    if (/明天|下周|保证|答应|一定/.test(userText)) {
      return "这句话我不替他乱答应。\n---\n你值得听到他本人认真说，也值得看见他真的做到。";
    }
    const index = Math.abs(userText.length) % FALLBACK_REPLIES.length;
    return FALLBACK_REPLIES[index];
  }
}
