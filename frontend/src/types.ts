export type ResearchMode = "git" | "lit";

export type ResponseLanguage =
  | "English"
  | "Mandarin Chinese"
  | "Japanese"
  | "Hindi"
  | "Spanish"
  | "French"
  | "German";

export interface ResearchResult {
  status: string;
  domain: string;
  plan: string;
  raw_markdown: string;
  query: string;
  repo_link?: string;
  parsed_files?: string[];
  mode: ResearchMode;
  language: ResponseLanguage;
  created_at: string;
}

export interface HistoryItem {
  id: string;
  query: string;
  time: string;
  domain: string;
  mode: ResearchMode;
  data: ResearchResult;
}

export interface HealthResponse {
  status: string;
  service: string;
}

export type HealthState =
  | { state: "checking" }
  | { state: "online"; service: string }
  | { state: "offline"; message: string };
