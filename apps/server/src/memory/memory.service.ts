import { Inject, Injectable } from "@nestjs/common";
import { MemoryType } from "@prisma/client";
import { LLM_PROVIDER } from "../llm/llm.module";
import { LlmProvider } from "../llm/llm.types";
import { PrismaService } from "../prisma/prisma.service";
import { RetrievedMemoryPromptItem } from "../prompts/prompt-types";

interface RawMemoryRow {
  content: string;
  mem_type: string;
  created_at: Date;
  importance: number;
}

interface ExtractedMemory {
  type: MemoryType;
  content: string;
  importance: number;
  expireHint?: string;
}

@Injectable()
export class MemoryService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider
  ) {}

  async retrieve(bindingId: string, query: string): Promise<RetrievedMemoryPromptItem[]> {
    try {
      const embedding = await this.llmProvider.embed(query, { timeoutMs: 4000 });
      if (embedding.length === 1024) {
        return await this.retrieveByVector(bindingId, embedding);
      }
    } catch (error) {
      console.warn("memory_retrieve_vector_failed", error instanceof Error ? error.message : error);
    }

    return this.retrieveFallback(bindingId);
  }

  async maybeExtractFromConversation(bindingId: string, conversationId: string) {
    try {
      const msgCount = await this.prisma.message.count({
        where: { binding_id: bindingId, conversation_id: conversationId }
      });

      if (msgCount < 20 || msgCount % 20 !== 0) {
        return;
      }

      const messages = await this.prisma.message.findMany({
        where: { binding_id: bindingId, conversation_id: conversationId },
        orderBy: { created_at: "desc" },
        take: 20
      });

      const ordered = messages.reverse();
      const extracted = await this.extractMemories(
        ordered.map((message) => `${message.sender}: ${message.content}`).join("\n")
      );

      for (const item of extracted) {
        const memory = await this.prisma.memory.create({
          data: {
            binding_id: bindingId,
            mem_type: item.type,
            content: item.content,
            importance: item.importance,
            expires_at: this.expireDate(item.expireHint)
          }
        });
        await this.tryAttachEmbedding(memory.id, item.content);
      }
    } catch (error) {
      console.warn("memory_extract_failed", error instanceof Error ? error.message : error);
    }
  }

  private async retrieveByVector(bindingId: string, embedding: number[]): Promise<RetrievedMemoryPromptItem[]> {
    const vectorLiteral = `[${embedding.join(",")}]`;
    const rows = await this.prisma.$queryRawUnsafe<RawMemoryRow[]>(
      `
      SELECT content, mem_type, created_at, importance,
        (1 - (embedding <=> $2::vector)) * (importance / 5.0)
          * exp(-EXTRACT(EPOCH FROM (now() - created_at)) / 86400.0 / 30.0) AS score
      FROM memories
      WHERE binding_id = $1 AND is_active
        AND embedding IS NOT NULL
        AND (expires_at IS NULL OR expires_at > now())
      ORDER BY score DESC
      LIMIT 5
      `,
      bindingId,
      vectorLiteral
    );

    if (!rows.length) {
      return this.retrieveFallback(bindingId);
    }

    return rows.map((row) => ({
      content: row.content,
      memType: row.mem_type,
      createdAt: row.created_at,
      importance: row.importance
    }));
  }

  private async retrieveFallback(bindingId: string): Promise<RetrievedMemoryPromptItem[]> {
    const [memories, vault] = await Promise.all([
      this.prisma.memory.findMany({
        where: {
          binding_id: bindingId,
          is_active: true,
          OR: [{ expires_at: null }, { expires_at: { gt: new Date() } }]
        },
        orderBy: [{ importance: "desc" }, { created_at: "desc" }],
        take: 4
      }),
      this.prisma.memoryVault.findMany({
        where: { binding_id: bindingId },
        orderBy: [{ last_fed_at: "asc" }, { created_at: "desc" }],
        take: 1
      })
    ]);

    return [
      ...memories.map((memory) => ({
        content: memory.content,
        memType: memory.mem_type,
        createdAt: memory.created_at,
        importance: memory.importance
      })),
      ...vault.map((item) => ({
        content: `${item.title}：${item.content}`,
        memType: "memory_vault",
        createdAt: item.memory_date || item.created_at,
        importance: 4
      }))
    ].slice(0, 5);
  }

  private async extractMemories(transcript: string): Promise<ExtractedMemory[]> {
    try {
      const content = await this.llmProvider.complete(
        [
          {
            role: "system",
            content:
              "你是 EchoLove 的记忆提取器。只输出 JSON 数组，每项包含 type、content、importance、expire_hint。type 只能是 fact/emotion/preference/event/complaint，importance 为 1-5。不要引用大段聊天原文。"
          },
          {
            role: "user",
            content: transcript
          }
        ],
        { timeoutMs: 5000, temperature: 0.2 }
      );
      const parsed = JSON.parse(this.extractJsonArray(content)) as Array<Record<string, unknown>>;
      return parsed
        .map((item) => this.normalizeExtractedMemory(item))
        .filter((item): item is ExtractedMemory => Boolean(item))
        .slice(0, 5);
    } catch {
      return this.heuristicExtract(transcript);
    }
  }

  private heuristicExtract(transcript: string): ExtractedMemory[] {
    const lines = transcript
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.includes("wife:"))
      .slice(-3);

    return lines.map((line) => ({
      type: line.includes("委屈") || line.includes("生气") ? MemoryType.complaint : MemoryType.emotion,
      content: line.replace(/^wife:\s*/, "").slice(0, 180),
      importance: line.includes("不爱") || line.includes("委屈") ? 5 : 3
    }));
  }

  private normalizeExtractedMemory(item: Record<string, unknown>): ExtractedMemory | null {
    const content = typeof item.content === "string" ? item.content.trim() : "";
    if (!content) {
      return null;
    }
    const type = this.normalizeType(item.type);
    const importance = typeof item.importance === "number" ? Math.round(item.importance) : 3;
    return {
      type,
      content,
      importance: Math.min(5, Math.max(1, importance)),
      expireHint: typeof item.expire_hint === "string" ? item.expire_hint : undefined
    };
  }

  private normalizeType(value: unknown): MemoryType {
    if (
      value === MemoryType.fact ||
      value === MemoryType.emotion ||
      value === MemoryType.preference ||
      value === MemoryType.event ||
      value === MemoryType.complaint
    ) {
      return value;
    }
    return MemoryType.emotion;
  }

  private extractJsonArray(content: string): string {
    const start = content.indexOf("[");
    const end = content.lastIndexOf("]");
    if (start < 0 || end <= start) {
      throw new Error("json array not found");
    }
    return content.slice(start, end + 1);
  }

  private expireDate(expireHint?: string): Date | null {
    if (!expireHint) {
      return null;
    }
    if (expireHint.includes("30")) {
      return new Date(Date.now() + 30 * 86400000);
    }
    if (expireHint.includes("7")) {
      return new Date(Date.now() + 7 * 86400000);
    }
    return null;
  }

  private async tryAttachEmbedding(memoryId: string, content: string) {
    try {
      const embedding = await this.llmProvider.embed(content, { timeoutMs: 4000 });
      if (embedding.length !== 1024) {
        return;
      }
      const vectorLiteral = `[${embedding.join(",")}]`;
      await this.prisma.$executeRawUnsafe("UPDATE memories SET embedding = $1::vector WHERE id = $2", vectorLiteral, memoryId);
    } catch (error) {
      console.warn("memory_embedding_failed", error instanceof Error ? error.message : error);
    }
  }
}
