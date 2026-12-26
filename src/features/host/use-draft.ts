import type { WizardFormValues } from "@/features/host/types";

const DRAFT_VERSION = 1;

export type WizardDraft = {
  version: number;
  step: number;
  values: WizardFormValues;
  savedAt: string;
};

export function readDraft(key: string): WizardDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WizardDraft;
    if (parsed.version !== DRAFT_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, step: number, values: WizardFormValues) {
  if (typeof window === "undefined") return;
  try {
    const draft: WizardDraft = {
      version: DRAFT_VERSION,
      step,
      values,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // localStorage can throw in private browsing or when full — losing
    // autosave silently beats crashing the wizard over it.
  }
}

export function clearDraft(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}
