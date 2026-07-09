import { Inject, Injectable } from "@nestjs/common";
import { BindingStatus, UploadedBy, UserRole } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import { extname, join } from "path";
import { randomBytes } from "crypto";
import { BusinessErrorCode, ok } from "@echolove/shared";
import { BusinessException } from "../common/business.exception";
import { AuthUser } from "../common/types/auth-user";
import { LLM_PROVIDER } from "../llm/llm.module";
import { LlmProvider } from "../llm/llm.types";
import { PrismaService } from "../prisma/prisma.service";
import { CreateMemoryVaultDto } from "./dto/create-memory-vault.dto";
import { UpdateMemoryVaultDto } from "./dto/update-memory-vault.dto";

@Injectable()
export class MemoryVaultService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(LLM_PROVIDER) private readonly llmProvider: LlmProvider
  ) {}

  async list(user: AuthUser) {
    const binding = await this.getBinding(user);
    const items = await this.prisma.memoryVault.findMany({
      where: { binding_id: binding.id },
      orderBy: [{ memory_date: "desc" }, { created_at: "desc" }]
    });
    return ok({ items: items.map((item) => this.serialize(item)) });
  }

  async create(user: AuthUser, dto: CreateMemoryVaultDto) {
    const binding = await this.getBinding(user);
    const photos = await this.persistPhotos(dto.photos || []);
    const item = await this.prisma.memoryVault.create({
      data: {
        binding_id: binding.id,
        title: dto.title.trim(),
        content: dto.content.trim(),
        memory_date: dto.memoryDate ? new Date(`${dto.memoryDate.slice(0, 10)}T00:00:00.000Z`) : null,
        photos,
        uploaded_by: user.role === UserRole.husband ? UploadedBy.husband : UploadedBy.wife
      }
    });
    void this.attachEmbedding(item.id, `${item.title}：${item.content}`);
    return ok({ item: this.serialize(item) });
  }

  async update(user: AuthUser, id: string, dto: UpdateMemoryVaultDto) {
    const binding = await this.getBinding(user);
    const existing = await this.prisma.memoryVault.findFirst({ where: { id, binding_id: binding.id } });
    if (!existing) {
      throw new BusinessException(BusinessErrorCode.NotFound, "回忆不存在", 404);
    }

    const photos = dto.photos ? await this.persistPhotos(dto.photos) : this.stringArray(existing.photos);
    const item = await this.prisma.memoryVault.update({
      where: { id },
      data: {
        title: dto.title?.trim() || existing.title,
        content: dto.content?.trim() || existing.content,
        memory_date: dto.memoryDate ? new Date(`${dto.memoryDate.slice(0, 10)}T00:00:00.000Z`) : existing.memory_date,
        photos
      }
    });
    void this.attachEmbedding(item.id, `${item.title}：${item.content}`);
    return ok({ item: this.serialize(item) });
  }

  async delete(user: AuthUser, id: string) {
    const binding = await this.getBinding(user);
    const existing = await this.prisma.memoryVault.findFirst({ where: { id, binding_id: binding.id } });
    if (!existing) {
      throw new BusinessException(BusinessErrorCode.NotFound, "回忆不存在", 404);
    }
    await this.prisma.memoryVault.delete({ where: { id } });
    return ok({ deleted: true });
  }

  private async getBinding(user: AuthUser) {
    const binding =
      user.role === UserRole.husband
        ? await this.prisma.coupleBinding.findUnique({ where: { husband_id: user.userId } })
        : await this.prisma.coupleBinding.findUnique({ where: { wife_id: user.userId } });

    if (!binding || (user.role === UserRole.wife && binding.status !== BindingStatus.active)) {
      throw new BusinessException(BusinessErrorCode.Forbidden, "请先完成夫妻绑定", 403);
    }
    return binding;
  }

  private async persistPhotos(photos: string[]) {
    const paths: string[] = [];
    for (const photo of photos.slice(0, 6)) {
      if (photo.startsWith("/uploads/")) {
        paths.push(photo);
        continue;
      }
      if (!photo.startsWith("data:image/")) {
        continue;
      }
      const match = photo.match(/^data:image\/(png|jpe?g|webp);base64,(.+)$/);
      if (!match) {
        continue;
      }
      const ext = match[1] === "jpeg" ? "jpg" : match[1];
      const buffer = Buffer.from(match[2], "base64");
      if (buffer.byteLength > 520 * 1024) {
        throw new BusinessException(BusinessErrorCode.ValidationFailed, "单张图片不能超过 500KB", 422);
      }
      const dir = join(process.cwd(), "uploads", "memory-vault");
      await mkdir(dir, { recursive: true });
      const filename = `${Date.now()}-${randomBytes(6).toString("hex")}.${extname(`x.${ext}`).slice(1)}`;
      await writeFile(join(dir, filename), buffer);
      paths.push(`/uploads/memory-vault/${filename}`);
    }
    return paths;
  }

  private async attachEmbedding(id: string, content: string) {
    try {
      const embedding = await this.llmProvider.embed(content, { timeoutMs: 4000 });
      if (embedding.length !== 1024) {
        return;
      }
      await this.prisma.$executeRawUnsafe(
        "UPDATE memory_vault SET embedding = $1::vector WHERE id = $2",
        `[${embedding.join(",")}]`,
        id
      );
    } catch (error) {
      console.warn("memory_vault_embedding_failed", error instanceof Error ? error.message : error);
    }
  }

  private serialize(item: {
    id: string;
    title: string;
    content: string;
    photos: unknown;
    memory_date: Date | null;
    uploaded_by: UploadedBy;
    last_fed_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      id: item.id,
      title: item.title,
      content: item.content,
      photos: this.stringArray(item.photos),
      memoryDate: item.memory_date,
      uploadedBy: item.uploaded_by,
      lastFedAt: item.last_fed_at,
      createdAt: item.created_at,
      updatedAt: item.updated_at
    };
  }

  private stringArray(value: unknown): string[] {
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  }
}
