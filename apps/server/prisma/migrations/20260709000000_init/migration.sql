CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE "UserRole" AS ENUM ('husband', 'wife');
CREATE TYPE "UserStatus" AS ENUM ('active', 'disabled');
CREATE TYPE "BindingStatus" AS ENUM ('pending', 'active', 'dissolved');
CREATE TYPE "FactType" AS ENUM ('anniversary', 'her_like', 'her_dislike', 'kid', 'sweet_memory', 'other');
CREATE TYPE "FactSource" AS ENUM ('husband', 'wife', 'correction');
CREATE TYPE "ConversationType" AS ENUM ('chat');
CREATE TYPE "MessageSender" AS ENUM ('wife', 'persona', 'system');
CREATE TYPE "EmotionMode" AS ENUM ('chat', 'angry', 'insecure', 'sad', 'work_doubt');
CREATE TYPE "MemoryType" AS ENUM ('fact', 'emotion', 'preference', 'event', 'complaint');
CREATE TYPE "DiaryTranslateStatus" AS ENUM ('pending', 'completed', 'failed');
CREATE TYPE "WifeReaction" AS ENUM ('heart', 'hug', 'kiss');
CREATE TYPE "UploadedBy" AS ENUM ('husband', 'wife');
CREATE TYPE "PushTaskType" AS ENUM ('morning_greet', 'night_greet', 'memory_feed', 'anniversary', 'miss_you', 'crisis_alert', 'husband_reminder', 'promise_due');
CREATE TYPE "TargetRole" AS ENUM ('husband', 'wife');
CREATE TYPE "PushTaskStatus" AS ENUM ('pending', 'sent', 'failed', 'canceled');

CREATE TABLE "users" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "role" "UserRole" NOT NULL,
  "nickname" TEXT,
  "avatar_url" TEXT,
  "status" "UserStatus" NOT NULL DEFAULT 'active',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_active_at" TIMESTAMP(3),
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "couple_bindings" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "husband_id" TEXT NOT NULL,
  "wife_id" TEXT,
  "invite_code" TEXT NOT NULL,
  "invite_expires_at" TIMESTAMP(3) NOT NULL,
  "status" "BindingStatus" NOT NULL DEFAULT 'pending',
  "bound_at" TIMESTAMP(3),
  "crisis_notify_enabled" BOOLEAN NOT NULL DEFAULT true,
  "crisis_notify_authorized_by_wife" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "couple_bindings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "couple_bindings_husband_id_fkey" FOREIGN KEY ("husband_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "couple_bindings_wife_id_fkey" FOREIGN KEY ("wife_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "persona_profiles" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "husband_name" TEXT,
  "years_together" INTEGER,
  "personality_type" TEXT,
  "speech_style" TEXT,
  "catchphrases" JSONB NOT NULL DEFAULT '[]',
  "wife_nicknames" JSONB NOT NULL DEFAULT '[]',
  "husband_nickname" TEXT,
  "forbidden_phrases" JSONB NOT NULL DEFAULT '[]',
  "coaxing_style" TEXT,
  "emoji_style" TEXT,
  "job_description" TEXT,
  "work_schedule" TEXT,
  "motivation_quote" TEXT,
  "promises" JSONB NOT NULL DEFAULT '[]',
  "forbidden_topics" JSONB NOT NULL DEFAULT '[]',
  "opening_letter" TEXT,
  "opening_letter_read" BOOLEAN NOT NULL DEFAULT false,
  "completeness" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "persona_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "persona_profiles_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "persona_profiles_completeness_check" CHECK ("completeness" >= 0 AND "completeness" <= 100)
);

CREATE TABLE "persona_facts" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "fact_type" "FactType" NOT NULL,
  "content" TEXT NOT NULL,
  "fact_date" TIMESTAMP(3),
  "recurring" BOOLEAN NOT NULL DEFAULT false,
  "source" "FactSource" NOT NULL DEFAULT 'husband',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "persona_facts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "persona_facts_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "wife_calibrations" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "wants_to_hear_when_angry" TEXT,
  "wants_to_hear_when_insecure" TEXT,
  "insecure_moments" TEXT,
  "his_warmest_behaviors" TEXT,
  "his_unsaid_tenderness" TEXT,
  "expected_coaxing" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wife_calibrations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "wife_calibrations_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "style_corrections" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "correction" TEXT NOT NULL,
  "trigger_type" TEXT NOT NULL,
  "trigger_count" INTEGER NOT NULL DEFAULT 1,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "style_corrections_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "style_corrections_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "conversations" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "conv_type" "ConversationType" NOT NULL DEFAULT 'chat',
  "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_msg_at" TIMESTAMP(3),
  CONSTRAINT "conversations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "conversations_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "messages" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "conversation_id" TEXT NOT NULL,
  "binding_id" TEXT NOT NULL,
  "sender" "MessageSender" NOT NULL,
  "content" TEXT NOT NULL,
  "emotion_mode" "EmotionMode",
  "emotion_intensity" INTEGER,
  "crisis_flag" BOOLEAN NOT NULL DEFAULT false,
  "prompt_version" TEXT,
  "llm_model" TEXT,
  "feedback" INTEGER,
  "feedback_reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "messages_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "messages_feedback_check" CHECK ("feedback" IS NULL OR "feedback" IN (-1, 1)),
  CONSTRAINT "messages_emotion_intensity_check" CHECK ("emotion_intensity" IS NULL OR ("emotion_intensity" >= 1 AND "emotion_intensity" <= 5))
);

CREATE TABLE "memories" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "mem_type" "MemoryType" NOT NULL,
  "content" TEXT NOT NULL,
  "importance" INTEGER NOT NULL DEFAULT 3,
  "embedding" vector(1024),
  "source_msg_id" TEXT,
  "expires_at" TIMESTAMP(3),
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "memories_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "memories_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "memories_source_msg_id_fkey" FOREIGN KEY ("source_msg_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "memories_importance_check" CHECK ("importance" >= 1 AND "importance" <= 5)
);

CREATE TABLE "emotion_logs" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "log_date" TIMESTAMP(3) NOT NULL,
  "dominant_mode" "EmotionMode" NOT NULL,
  "avg_intensity" DOUBLE PRECISION NOT NULL,
  "msg_count" INTEGER NOT NULL,
  "summary" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "emotion_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "emotion_logs_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "diary_entries" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "work_tags" JSONB NOT NULL DEFAULT '[]',
  "raw_content" TEXT NOT NULL,
  "overtime_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "translated_content" TEXT,
  "translate_status" "DiaryTranslateStatus" NOT NULL DEFAULT 'pending',
  "wife_read" BOOLEAN NOT NULL DEFAULT false,
  "wife_reaction" "WifeReaction",
  "diary_date" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "diary_entries_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "diary_entries_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "miss_you_events" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "context_note" TEXT,
  "pushed" BOOLEAN NOT NULL DEFAULT false,
  "wife_read" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "miss_you_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "miss_you_events_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "memory_vault" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "photos" JSONB NOT NULL DEFAULT '[]',
  "memory_date" TIMESTAMP(3),
  "uploaded_by" "UploadedBy" NOT NULL,
  "embedding" vector(1024),
  "last_fed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "memory_vault_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "memory_vault_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "push_tasks" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "binding_id" TEXT NOT NULL,
  "task_type" "PushTaskType" NOT NULL,
  "target_role" "TargetRole" NOT NULL,
  "payload" JSONB NOT NULL DEFAULT '{}',
  "scheduled_at" TIMESTAMP(3) NOT NULL,
  "status" "PushTaskStatus" NOT NULL DEFAULT 'pending',
  "sent_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "push_tasks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "push_tasks_binding_id_fkey" FOREIGN KEY ("binding_id") REFERENCES "couple_bindings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "couple_bindings_husband_id_key" ON "couple_bindings"("husband_id");
CREATE UNIQUE INDEX "couple_bindings_wife_id_key" ON "couple_bindings"("wife_id");
CREATE UNIQUE INDEX "couple_bindings_invite_code_key" ON "couple_bindings"("invite_code");
CREATE UNIQUE INDEX "persona_profiles_binding_id_key" ON "persona_profiles"("binding_id");
CREATE UNIQUE INDEX "wife_calibrations_binding_id_key" ON "wife_calibrations"("binding_id");
CREATE UNIQUE INDEX "emotion_logs_binding_id_log_date_key" ON "emotion_logs"("binding_id", "log_date");
CREATE UNIQUE INDEX "diary_entries_binding_id_diary_date_key" ON "diary_entries"("binding_id", "diary_date");

CREATE INDEX "persona_facts_binding_id_idx" ON "persona_facts"("binding_id");
CREATE INDEX "style_corrections_binding_id_idx" ON "style_corrections"("binding_id");
CREATE INDEX "conversations_binding_id_idx" ON "conversations"("binding_id");
CREATE INDEX "messages_binding_id_created_at_idx" ON "messages"("binding_id", "created_at");
CREATE INDEX "messages_conversation_id_created_at_idx" ON "messages"("conversation_id", "created_at");
CREATE INDEX "memories_binding_id_idx" ON "memories"("binding_id");
CREATE INDEX "emotion_logs_binding_id_idx" ON "emotion_logs"("binding_id");
CREATE INDEX "diary_entries_binding_id_idx" ON "diary_entries"("binding_id");
CREATE INDEX "miss_you_events_binding_id_created_at_idx" ON "miss_you_events"("binding_id", "created_at");
CREATE INDEX "memory_vault_binding_id_idx" ON "memory_vault"("binding_id");
CREATE INDEX "push_tasks_binding_id_scheduled_at_idx" ON "push_tasks"("binding_id", "scheduled_at");
CREATE INDEX "push_tasks_status_scheduled_at_idx" ON "push_tasks"("status", "scheduled_at");

CREATE INDEX "memories_embedding_hnsw_idx" ON "memories" USING hnsw ("embedding" vector_cosine_ops) WHERE "embedding" IS NOT NULL;
CREATE INDEX "memory_vault_embedding_hnsw_idx" ON "memory_vault" USING hnsw ("embedding" vector_cosine_ops) WHERE "embedding" IS NOT NULL;
