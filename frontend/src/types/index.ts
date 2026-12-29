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

/** Where a document's text came from. Missing means PDF (older saved documents). */
export type DocumentSourceType = 'PDF' | 'AUDIO';

/** Recordings are transcribed in the background. Missing means READY. */
export type DocumentStatus = 'PROCESSING' | 'READY' | 'FAILED';

/** What the backend is doing with a recording that is PROCESSING. */
export type DocumentStage = 'QUEUED' | 'TRANSCRIBING' | 'INDEXING';

/** A PDF or recording the backend has read, chunked and embedded. */
export interface UploadedDocument {
  documentId: string;
  fileName: string;
  /** 0 for recordings. */
  pageCount: number;
  characterCount: number;
  uploadedAt: number;
  sourceType?: DocumentSourceType;
  /** For transcribed files: whether it was a recording or a video. */
  mediaKind?: 'audio' | 'video';
  /** The original file is stored on the server, so it can be played back. */
  hasMedia?: boolean;
  status?: DocumentStatus;
  stage?: DocumentStage;
  /** Length of a recording, in seconds. */
  durationSeconds?: number;
  /** Why a recording failed. */
  errorMessage?: string;
}