"use client";

const DRAFTS_KEY = "carousel-studio-drafts-v1";
const LEGACY_DRAFT_KEY = "carousel-studio-draft";
const MAX_DRAFTS = 50;

export type DraftSlide = {
  header: string;
  body: string;
  layoutTemplateId?: string;
};

export type DraftSnapshot = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  prompt: string;
  selectedTemplateId: string;
  slides: DraftSlide[];
  activeSlideIndex: number;
  socialHandle: string;
  requestedSlideCount: number;
};

type DraftCollection = {
  version: 1;
  drafts: DraftSnapshot[];
};

type DraftInput = Omit<DraftSnapshot, "id" | "title" | "createdAt" | "updatedAt"> & {
  title?: string;
};

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function normalizeSlide(value: unknown): DraftSlide | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as { header?: unknown; body?: unknown; layoutTemplateId?: unknown };
  if (typeof candidate.header !== "string" || typeof candidate.body !== "string") return null;
  return {
    header: candidate.header,
    body: candidate.body,
    layoutTemplateId:
      typeof candidate.layoutTemplateId === "string" ? candidate.layoutTemplateId : "title-body",
  };
}

function deriveTitle(input: DraftInput) {
  const promptTitle = input.prompt.trim().replace(/\s+/g, " ");
  if (promptTitle.length > 0) {
    return promptTitle.slice(0, 48);
  }
  const firstHeader = input.slides[0]?.header?.trim();
  if (firstHeader) return firstHeader.slice(0, 48);
  return "Untitled Draft";
}

function normalizeDraft(value: unknown): DraftSnapshot | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<DraftSnapshot>;
  if (typeof candidate.id !== "string") return null;
  if (typeof candidate.prompt !== "string") return null;
  if (typeof candidate.selectedTemplateId !== "string") return null;
  if (typeof candidate.socialHandle !== "string") return null;
  if (typeof candidate.requestedSlideCount !== "number") return null;
  const slides = Array.isArray(candidate.slides)
    ? candidate.slides.map(normalizeSlide).filter(Boolean)
    : [];

  const createdAt =
    typeof candidate.createdAt === "string" && candidate.createdAt.length > 0
      ? candidate.createdAt
      : new Date().toISOString();
  const updatedAt =
    typeof candidate.updatedAt === "string" && candidate.updatedAt.length > 0
      ? candidate.updatedAt
      : createdAt;
  const title =
    typeof candidate.title === "string" && candidate.title.trim().length > 0
      ? candidate.title.trim().slice(0, 64)
      : deriveTitle({
          prompt: candidate.prompt,
          selectedTemplateId: candidate.selectedTemplateId,
          slides,
          activeSlideIndex:
            typeof candidate.activeSlideIndex === "number" ? candidate.activeSlideIndex : 0,
          socialHandle: candidate.socialHandle,
          requestedSlideCount: candidate.requestedSlideCount,
        });

  return {
    id: candidate.id,
    title,
    createdAt,
    updatedAt,
    prompt: candidate.prompt,
    selectedTemplateId: candidate.selectedTemplateId,
    slides,
    activeSlideIndex: typeof candidate.activeSlideIndex === "number" ? candidate.activeSlideIndex : 0,
    socialHandle: candidate.socialHandle,
    requestedSlideCount: candidate.requestedSlideCount,
  };
}

function readCollection(): DraftCollection {
  if (!canUseStorage()) return { version: 1, drafts: [] };
  const raw = localStorage.getItem(DRAFTS_KEY);
  if (!raw) return { version: 1, drafts: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<DraftCollection>;
    if (!Array.isArray(parsed.drafts)) return { version: 1, drafts: [] };
    const drafts = parsed.drafts.map(normalizeDraft).filter(Boolean) as DraftSnapshot[];
    return { version: 1, drafts };
  } catch {
    return { version: 1, drafts: [] };
  }
}

function writeCollection(collection: DraftCollection) {
  if (!canUseStorage()) return;
  localStorage.setItem(DRAFTS_KEY, JSON.stringify(collection));
}

export function migrateLegacyDraftIfNeeded() {
  if (!canUseStorage()) return;
  const hasNewStore = localStorage.getItem(DRAFTS_KEY);
  const legacyRaw = localStorage.getItem(LEGACY_DRAFT_KEY);
  if (hasNewStore || !legacyRaw) return;

  try {
    const parsed = JSON.parse(legacyRaw) as Partial<DraftSnapshot>;
    const now = new Date().toISOString();
    const migratedInput: DraftInput = {
      prompt: typeof parsed.prompt === "string" ? parsed.prompt : "",
      selectedTemplateId:
        typeof parsed.selectedTemplateId === "string" ? parsed.selectedTemplateId : "template-red-peach-pink",
      slides: Array.isArray(parsed.slides)
        ? (parsed.slides.map(normalizeSlide).filter(Boolean) as DraftSlide[])
        : [],
      activeSlideIndex: typeof parsed.activeSlideIndex === "number" ? parsed.activeSlideIndex : 0,
      socialHandle: typeof parsed.socialHandle === "string" ? parsed.socialHandle : "",
      requestedSlideCount:
        typeof parsed.requestedSlideCount === "number" ? parsed.requestedSlideCount : 7,
      title: "Migrated Draft",
    };
    const migrated: DraftSnapshot = {
      id: crypto.randomUUID(),
      title: migratedInput.title,
      createdAt: now,
      updatedAt: now,
      ...migratedInput,
    };
    writeCollection({ version: 1, drafts: [migrated] });
  } catch {
    // Ignore malformed legacy payloads and still clear key.
  } finally {
    localStorage.removeItem(LEGACY_DRAFT_KEY);
  }
}

export function getDrafts() {
  migrateLegacyDraftIfNeeded();
  const collection = readCollection();
  return collection.drafts.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function getDraftById(draftId: string) {
  return getDrafts().find((draft) => draft.id === draftId) ?? null;
}

export function saveDraftAsNew(input: DraftInput) {
  const now = new Date().toISOString();
  const draft: DraftSnapshot = {
    id: crypto.randomUUID(),
    title: (input.title?.trim() || deriveTitle(input)).slice(0, 64),
    createdAt: now,
    updatedAt: now,
    ...input,
  };
  const collection = readCollection();
  const drafts = [draft, ...collection.drafts]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, MAX_DRAFTS);
  writeCollection({ version: 1, drafts });
  return draft;
}

export function overwriteDraft(draftId: string, input: DraftInput) {
  const collection = readCollection();
  const existing = collection.drafts.find((draft) => draft.id === draftId);
  if (!existing) return null;
  const nextTitle = (input.title?.trim() || deriveTitle(input)).slice(0, 64);
  const updated: DraftSnapshot = {
    ...existing,
    ...input,
    title: nextTitle,
    updatedAt: new Date().toISOString(),
  };
  const drafts = collection.drafts
    .map((draft) => (draft.id === draftId ? updated : draft))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  writeCollection({ version: 1, drafts });
  return updated;
}

export function deleteDraft(draftId: string) {
  const collection = readCollection();
  writeCollection({ version: 1, drafts: collection.drafts.filter((draft) => draft.id !== draftId) });
}

export function renameDraft(draftId: string, title: string) {
  const trimmed = title.trim();
  if (!trimmed) return null;
  const collection = readCollection();
  const existing = collection.drafts.find((draft) => draft.id === draftId);
  if (!existing) return null;
  const renamed: DraftSnapshot = {
    ...existing,
    title: trimmed.slice(0, 64),
    updatedAt: new Date().toISOString(),
  };
  const drafts = collection.drafts
    .map((draft) => (draft.id === draftId ? renamed : draft))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  writeCollection({ version: 1, drafts });
  return renamed;
}
