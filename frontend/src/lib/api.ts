import type { HealthResponse, ResponseLanguage } from "../types";

const API_BASE_STORAGE_KEY = "pf-api-base-url";
const REQUEST_TIMEOUT_MS = 180_000;

export function getApiBaseUrl(): string {
  try {
    const override = localStorage.getItem(API_BASE_STORAGE_KEY)?.trim();
    if (override) return override.replace(/\/+$/, "");
  } catch {
    // Ignore storage access errors in restricted browsers.
  }
  const envBase = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  return envBase ? envBase.replace(/\/+$/, "") : "";
}

export function setApiBaseUrlOverride(url: string): void {
  const cleaned = url.trim().replace(/\/+$/, "");
  try {
    if (cleaned) localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
    else localStorage.removeItem(API_BASE_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function getEndpointUrl(path: string): string {
  const base = getApiBaseUrl();
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseErrorDetail(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) return String(data.detail[0].msg);
  } catch {
    // Fall back to plain status text.
  }
  return response.statusText || "Request failed.";
}

export async function checkHealth(): Promise<HealthResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(getEndpointUrl("/health"), {
      method: "GET",
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError(await parseErrorDetail(response), response.status);
    }
    return (await response.json()) as HealthResponse;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface ResearchApiPayload {
  query: string;
  repo_link: string;
  response_language: ResponseLanguage;
}

export interface RawBackendResult {
  status: string;
  domain: string;
  plan: string;
  raw_markdown: string;
}

export async function runResearch(payload: ResearchApiPayload): Promise<RawBackendResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(getEndpointUrl("/api/research"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError(await parseErrorDetail(response), response.status);
    }
    return (await response.json()) as RawBackendResult;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Backend analysis timed out. The model or search index took too long to complete.");
    }
    throw new ApiError(
      "Unable to connect to the Pathfinder backend. Verify the configured backend URL and confirm the API service is running."
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export interface LiteratureApiPayload {
  query: string;
  response_language: ResponseLanguage;
  doc_link: string;
  files: File[];
}

export async function runLiterature(payload: LiteratureApiPayload): Promise<RawBackendResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const form = new FormData();
  form.append("query", payload.query);
  form.append("response_language", payload.response_language);
  form.append("doc_link", payload.doc_link);
  for (const file of payload.files) {
    form.append("files", file, file.name);
  }

  try {
    const response = await fetch(getEndpointUrl("/api/literature"), {
      method: "POST",
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new ApiError(await parseErrorDetail(response), response.status);
    }
    return (await response.json()) as RawBackendResult;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Literature analysis timed out before completing.");
    }
    throw new ApiError(
      "Unable to connect to the Pathfinder backend. Verify the configured backend URL and confirm the API service is running."
    );
  } finally {
    window.clearTimeout(timer);
  }
}
