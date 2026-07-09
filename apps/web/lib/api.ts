export interface ApiResponse<T> {
  code: number;
  msg: string;
  data: T;
}

export class ApiError extends Error {
  constructor(
    public readonly code: number,
    message: string
  ) {
    super(message);
  }
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";

export async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    token?: string | null;
    headers?: Record<string, string>;
  } = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(options.headers || {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || payload.code !== 0) {
    throw new ApiError(payload.code, payload.msg || "请求失败");
  }

  return payload.data;
}

export interface AuthUser {
  id: string;
  email: string;
  role: "husband" | "wife";
  nickname: string | null;
  avatarUrl: string | null;
  bindingId: string | null;
}

export interface AuthResult {
  token: string;
  user: AuthUser;
}

export interface BindingStatus {
  bindingId: string | null;
  status: "none" | "pending" | "active" | "dissolved";
  isBound: boolean;
  inviteCode: string | null;
  inviteExpiresAt: string | null;
  partner: {
    id: string;
    nickname: string | null;
    avatar_url?: string | null;
  } | null;
}

export interface CreateInviteResult {
  bindingId: string;
  status: "pending" | "active" | "dissolved";
  inviteCode: string;
  inviteExpiresAt: string;
}

export interface QuestionnaireResult {
  answers: Record<string, unknown>;
  completeness: number;
  inviteCode: string | null;
  inviteExpiresAt: string | null;
}

export interface SaveQuestionnaireResult {
  saved: boolean;
  completed: boolean;
  completeness: number;
  inviteCode: string;
  inviteExpiresAt: string;
}

export interface InviteLetterResult {
  valid: boolean;
  inviteCode: string;
  husbandName: string;
  openingLetter: string;
  status: "pending" | "active" | "dissolved" | "expired";
}

export interface DiaryItem {
  id: string;
  workTags: string[];
  rawContent: string;
  overtimeHours: number;
  translatedContent: string | null;
  translateStatus: "pending" | "completed" | "failed";
  wifeRead?: boolean;
  wifeReaction?: "heart" | "hug" | "kiss" | null;
  diaryDate: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DiaryTimelineResult {
  items: DiaryItem[];
  stats: {
    totalDays: number;
    totalOvertimeHours: number;
  };
}

export interface MissYouEvent {
  id: string;
  contextNote: string | null;
  pushed: boolean;
  wifeRead: boolean;
  createdAt: string;
}

export interface MissYouResult {
  event: MissYouEvent | null;
}

export interface MemoryVaultItem {
  id: string;
  title: string;
  content: string;
  photos: string[];
  memoryDate: string | null;
  uploadedBy: "husband" | "wife";
  lastFedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryVaultListResult {
  items: MemoryVaultItem[];
}

export interface DashboardNotification {
  id: string;
  taskType: string;
  message: string;
  status: "pending" | "sent" | "failed" | "canceled";
  createdAt: string;
}

export interface HusbandDashboardResult {
  bindingStatus: "pending" | "active" | "dissolved";
  personaCompleteness: number;
  todayEmotion: {
    logDate: string;
    dominantMode: string;
    avgIntensity: number;
    summary: string;
  } | null;
  todayDiary: DiaryItem | null;
  diaryStats: {
    totalDays: number;
    totalOvertimeHours: number;
  };
  promiseReminders: Array<{
    content: string;
    validUntil: string;
    dueSoon: boolean;
    expired: boolean;
  }>;
  notifications: DashboardNotification[];
}

export interface WifeDashboardResult {
  greeting: string;
  latestMissYou: {
    id: string;
    contextNote: string | null;
    wifeRead: boolean;
    createdAt: string;
  } | null;
  todayDiary: DiaryItem | null;
  memoryFeed: {
    id: string;
    title: string;
    content: string;
    photos: string[];
  } | null;
  diaryStats: {
    totalDays: number;
    totalOvertimeHours: number;
  };
  notifications: DashboardNotification[];
}

export interface SetupStatusResult {
  dbConnected: boolean;
  needsSetup: boolean;
  userCount: number;
  llmConfigured: boolean;
  error?: string;
}

export interface AdminDashboardResult {
  totals: {
    users: number;
    bindings: number;
    messages: number;
  };
  emotionDistribution: Array<{
    mode: string | null;
    count: number;
  }>;
  negativeFeedback: Array<{
    id: string;
    bindingId: string;
    reason: string | null;
    emotionMode: string | null;
    contentPreview: string;
    createdAt: string;
  }>;
  angryComfort: {
    sessions: number;
    improved: number;
    successRate: number;
    samples: Array<{
      first: number;
      last: number;
      improved: boolean;
    }>;
  };
}

export interface ChatHistoryItem {
  id: string;
  conversationId: string;
  sender: "wife" | "persona" | "system";
  content: string;
  createdAt: string;
  emotionMode?: string | null;
  feedback?: number | null;
  feedbackReason?: string | null;
}

export interface ChatHistoryResult {
  items: ChatHistoryItem[];
  nextCursor: string | null;
}

export interface ChatDoneEvent {
  conversationId: string;
  message: ChatHistoryItem | null;
  fallback?: boolean;
  error?: string;
}

export async function streamChatMessage({
  token,
  content,
  conversationId,
  onDelta,
  onDone,
  onMeta
}: {
  token: string;
  content: string;
  conversationId?: string | null;
  onDelta: (text: string) => void;
  onDone: (event: ChatDoneEvent) => void;
  onMeta?: (event: unknown) => void;
}) {
  const response = await fetch(`${API_BASE_URL}/chat/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      content,
      conversationId: conversationId || undefined
    })
  });

  if (!response.ok || !response.body) {
    throw new ApiError(response.status, "消息发送失败");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split("\n\n");
    buffer = events.pop() || "";
    for (const eventText of events) {
      handleSseEvent(eventText, onDelta, onDone, onMeta);
    }
  }

  if (buffer.trim()) {
    handleSseEvent(buffer, onDelta, onDone, onMeta);
  }
}

function handleSseEvent(
  eventText: string,
  onDelta: (text: string) => void,
  onDone: (event: ChatDoneEvent) => void,
  onMeta?: (event: unknown) => void
) {
  const lines = eventText.split("\n");
  const event = lines.find((line) => line.startsWith("event:"))?.slice("event:".length).trim();
  const dataLine = lines.find((line) => line.startsWith("data:"));
  if (!event || !dataLine) {
    return;
  }
  const data = JSON.parse(dataLine.slice("data:".length).trim()) as { text?: string };
  if (event === "delta") {
    onDelta(data.text || "");
  } else if (event === "done") {
    onDone(data as ChatDoneEvent);
  } else if (event === "meta") {
    onMeta?.(data);
  }
}
