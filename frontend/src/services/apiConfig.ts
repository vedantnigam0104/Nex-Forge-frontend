/**
 * Backend API configuration.
 *
 * By default requests go to the same origin ("/api/...") and the Vite dev
 * server proxies them to the Spring Boot backend (see vite.config.ts).
 * Set VITE_API_BASE_URL (e.g. http://localhost:8081) to call the backend
 * directly instead, for example in a production build.
 */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

/** Slightly above the backend's Ollama timeout (120 s). */
export const CHAT_TIMEOUT_MS = 150_000;

export const HEALTH_TIMEOUT_MS = 6_000;

/** PDF upload also runs the embedding model, which can be slow on CPU. */
export const UPLOAD_TIMEOUT_MS = 300_000;

/** Must match spring.servlet.multipart.max-file-size on the backend. */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const buildApiUrl = (path: string): string =>
  `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Human-readable backend location for the System settings page. */
export const getBackendLabel = (): string =>
  API_BASE_URL || `${window.location.origin} (proxied to Spring Boot)`;
