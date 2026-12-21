export type EngineType = "FLOW" | "STEP" | "DATA" | "CALC" | "ADR";

export type BuildPhase = "P1" | "P2" | "P3" | "P4";

export type TopicStatus = "live" | "planned";

export interface TopicItem {
  slug: string;
  title: string;
  engine: EngineType;
  phase: BuildPhase;
  status: TopicStatus;
  free?: boolean;
  labSlug?: string;
}

export interface Track {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  description: string;
  tag: "Core" | "Data Edge" | "AI Edge" | "Staff Edge";
  accent: string;
  topics: TopicItem[];
}

export interface CaseStudy {
  slug: string;
  number: number;
  title: string;
  category: "Classic" | "AI & Staff Flagship";
  summary: string;
  concepts: string[];
  engine: EngineType;
  phase: BuildPhase;
  status: TopicStatus;
  free?: boolean;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface PrimerCard {
  label: string;
  title: string;
  body: string;
  tone?: "primary" | "info" | "warn" | "danger" | "success";
}

export interface LabMetadata {
  slug: string;
  title: string;
  subtitle: string;
  trackLabel: string;
  engineLabel: string;
  estimatedMinutes: number;
  free: boolean;
  primerCards: PrimerCard[];
  whenNotToUse: string;
  quiz: QuizQuestion[];
}
