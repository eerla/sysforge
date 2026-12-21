export interface LabProgress {
  challengeSolved: boolean;
  quizScore: number;
  quizTotal: number;
  updatedAt: string;
}

const STORAGE_KEY = "sysforge_progress_v1";

export function getAllProgress(): Record<string, LabProgress> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LabProgress>) : {};
  } catch {
    return {};
  }
}

export function getLabProgress(slug: string): LabProgress | null {
  const all = getAllProgress();
  return all[slug] ?? null;
}

export function saveLabProgress(slug: string, patch: Partial<LabProgress>): void {
  if (typeof window === "undefined") return;
  try {
    const all = getAllProgress();
    const prev = all[slug] ?? {
      challengeSolved: false,
      quizScore: 0,
      quizTotal: 0,
      updatedAt: new Date().toISOString(),
    };
    all[slug] = {
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    window.dispatchEvent(new Event("sysforge-progress"));
  } catch {
    // Ignore storage quota / privacy errors
  }
}
