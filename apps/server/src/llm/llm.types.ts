export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface CompleteOptions {
  model?: string;
  temperature?: number;
  timeoutMs?: number;
}

export interface StreamChatOptions extends CompleteOptions {
  signal?: AbortSignal;
}

export interface EmbedOptions {
  model?: string;
  timeoutMs?: number;
}

export interface LlmProvider {
  complete(messages: ChatMessage[], options?: CompleteOptions): Promise<string>;
  streamChat(messages: ChatMessage[], options?: StreamChatOptions): AsyncIterable<string>;
  embed(input: string, options?: EmbedOptions): Promise<number[]>;
}
