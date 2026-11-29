export type MessageRole = 'user' | 'assistant';

export type ThemePreference = 'dark' | 'light' | 'system';

/** Assistant modes supported by the backend (see AssistantRole.java). */
export type AssistantRole =
  | 'general-developer'
  | 'java-tutor'
  | 'code-reviewer'
  | 'debugging-assistant';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type ResponseStyle = 'Concise' | 'Detailed' | 'Step-by-step' | 'Code-first';

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: number;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  saved: boolean;
  memoryEnabled: boolean;
     /** Answer from the PDFs attached to this conversation (RAG). */
  useRag: boolean;
  /** Ids of the PDFs uploaded in this conversation. */
  documentIds: string[];
  role: AssistantRole;
  messages: ChatMessage[];
}

export interface AppSettings {
  theme: ThemePreference;
  sendMessageOnEnter: boolean;
  showTimestamps: boolean;
  defaultRole: AssistantRole;
  programmingLanguage: string;
  experienceLevel: ExperienceLevel;
  responseStyle: ResponseStyle;
  memoryEnabled: boolean;
}

export type ServiceState = 'online' | 'offline' | 'checking';

export interface HealthStatus {
  backend: ServiceState;
  ollama: ServiceState;
  model: string | null;
  modelAvailable: boolean | null;
  latencyMs: number | null;
  lastCheckedAt: number;
}

/** A PDF the backend has extracted, chunked and embedded. */
export interface UploadedDocument {
  documentId: string;
  fileName: string;
  pageCount: number;
  characterCount: number;
  uploadedAt: number;
}
