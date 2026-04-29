"use client";

import { useMutation } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DraftsSidebar } from "@/components/editor/drafts-sidebar";
import { ThemeCarousel } from "@/components/editor/theme-carousel";
import {
  deleteDraft,
  getDraftById,
  getDrafts,
  overwriteDraft,
  renameDraft,
  saveDraftAsNew,
  type DraftSnapshot,
} from "@/lib/drafts/storage";
import { SLIDE_LAYOUT_IDS, type SlideLayoutId } from "@/lib/layouts/slide-layouts";
import { getCustomThemes, saveCustomThemes } from "@/lib/templates/custom-themes";
import { STARTER_TEMPLATES, type StarterTemplate } from "@/lib/templates/starter-template";
import { useStudioStore } from "@/store/studio-store";

const CesdkEditor = dynamic(
  () => import("@/components/editor/cesdk-editor").then((mod) => mod.CesdkEditor),
  { ssr: false },
);

type LayoutResult = {
  pageTitle: string;
  slideOutline: Array<{
    header: string;
    body: string;
    layoutTemplateId: SlideLayoutId;
  }>;
  visualDirection: string;
};

type GeneratedSlide = {
  header: string;
  body: string;
  layoutTemplateId: SlideLayoutId;
};

const FONT_OPTIONS = ["Fraunces", "Canva Sans", "Inter", "Poppins", "DM Sans", "Merriweather"];
const THEME_SWATCHES_KEY = "carousel-studio-theme-swatches-v1";
const DEFAULT_THEME_SWATCHES = [
  "#000000",
  "#3B0D77",
  "#7B2CBF",
  "#AA1E3B",
  "#AD63C9",
  "#CF5B3E",
  "#E65D95",
  "#ECE9E0",
  "#EED9E1",
  "#F2C94C",
  "#EC9DB2",
  "#F2D0A1",
  "#EFD7D7",
  "#E8E8E8",
];

type ThemeDraft = {
  title: string;
  colors: [string, string, string];
  headingFont: string;
  bodyFont: string;
};

function normalizeHexColor(value: string) {
  const trimmed = value.trim();
  if (!/^#([a-fA-F0-9]{6})$/.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

function toTitleCase(value: string) {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function extractTopicSeed(prompt: string) {
  const cleaned = prompt
    .replace(/\b(build|create|make|write|generate)\b/gi, "")
    .replace(/\b(carousel|slides?)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length ? cleaned : "Your Topic";
}

export function StudioShell() {
  const [slides, setSlides] = useState<GeneratedSlide[]>([]);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [socialHandle, setSocialHandle] = useState("");
  const [socialHandleInput, setSocialHandleInput] = useState("");
  const [requestedSlideCount, setRequestedSlideCount] = useState(7);
  const [customTemplates, setCustomTemplates] = useState<StarterTemplate[]>([]);
  const [isEditingTheme, setIsEditingTheme] = useState(false);
  const [isCreatingTheme, setIsCreatingTheme] = useState(false);
  const [themeDraft, setThemeDraft] = useState<ThemeDraft | null>(null);
  const [activeColorPicker, setActiveColorPicker] = useState<0 | 1 | 2 | null>(null);
  const [isNativeColorPickerOpen, setIsNativeColorPickerOpen] = useState(false);
  const [themeSwatches, setThemeSwatches] = useState<string[]>(DEFAULT_THEME_SWATCHES);
  const [isDraftsOpen, setIsDraftsOpen] = useState(false);
  const [drafts, setDrafts] = useState<DraftSnapshot[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const customColorInputRef = useRef<HTMLInputElement | null>(null);
  const nativeColorPickerTimeoutRef = useRef<number | null>(null);
  const nativePendingColorRef = useRef<string | null>(null);
  const nativeTargetSwatchIndexRef = useRef<number | null>(null);
  const {
    prompt,
    selectedTemplateId,
    setPrompt,
    setTemplateId,
  } = useStudioStore();

  useEffect(() => {
    setCustomTemplates(getCustomThemes());
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem(THEME_SWATCHES_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      const normalized = parsed
        .filter((value): value is string => typeof value === "string")
        .map(normalizeHexColor)
        .filter(Boolean) as string[];
      if (normalized.length) {
        setThemeSwatches(Array.from(new Set(normalized)).slice(0, 30));
      }
    } catch {
      // Ignore invalid swatches payload.
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setThemeSwatches(DEFAULT_THEME_SWATCHES);
    localStorage.removeItem(THEME_SWATCHES_KEY);
  }, []);

  const layoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/ai/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, slideCount: requestedSlideCount }),
      });
      if (!response.ok) throw new Error("Layout generation failed");
      return (await response.json()) as LayoutResult;
    },
    onSuccess: (data) => {
      const defaultLayout = SLIDE_LAYOUT_IDS[0];
      const outlineSlides = data.slideOutline.map((item, index) => ({
        header: item.header.trim() || `Key Insight ${index + 2}`,
        body: item.body.trim() || "Provide one clear and actionable supporting detail.",
        layoutTemplateId: item.layoutTemplateId ?? defaultLayout,
      }));

      const createdSlides = [
        {
          header: data.pageTitle.trim() || "Cover Slide",
          body: "Set context for the carousel and prime what the audience will learn.",
          layoutTemplateId: "title-body" as SlideLayoutId,
        },
        ...outlineSlides,
      ].slice(0, requestedSlideCount);

      if (createdSlides.length === 1) {
        const topicSeed = extractTopicSeed(prompt);
        createdSlides[0] = {
          header: toTitleCase(topicSeed),
          body:
            createdSlides[0].body ||
            `A concise overview of ${topicSeed.toLowerCase()} with the most important idea and the key action to take next.`,
          layoutTemplateId: createdSlides[0].layoutTemplateId,
        };
      } else if (createdSlides.length > 1) {
        const topicSeed = extractTopicSeed(prompt);
        createdSlides[0] = {
          header: toTitleCase(topicSeed),
          body:
            createdSlides[0].body ||
            `A quick orientation to ${topicSeed.toLowerCase()}, why it matters now, and what the reader will learn in the next slides.`,
          layoutTemplateId: createdSlides[0].layoutTemplateId,
        };
        const lastIndex = createdSlides.length - 1;
        createdSlides[lastIndex] = {
          header: `Final Takeaway on ${toTitleCase(topicSeed)}`,
          body:
            createdSlides[lastIndex].body ||
            `Wrap up the core lesson on ${topicSeed.toLowerCase()}, reinforce the most actionable insight, and leave the reader with a clear next step.`,
          layoutTemplateId: createdSlides[lastIndex].layoutTemplateId,
        };
      }

      setSlides(createdSlides);
      setActiveSlideIndex(Math.max(createdSlides.length - 1, 0));
      setError(null);
    },
    onError: (err) => setError((err as Error).message),
  });

  const allTemplates = useMemo(
    () => [...customTemplates, ...STARTER_TEMPLATES],
    [customTemplates],
  );
  const selectedTemplate = useMemo(
    () => allTemplates.find((item) => item.id === selectedTemplateId) ?? null,
    [allTemplates, selectedTemplateId],
  );
  const isSelectedCustomTheme = useMemo(
    () => customTemplates.some((template) => template.id === selectedTemplateId),
    [customTemplates, selectedTemplateId],
  );

  useEffect(() => {
    if (!selectedTemplate) return;
    setThemeDraft({
      title: selectedTemplate.title,
      colors: [
        selectedTemplate.scene.colors[0],
        selectedTemplate.scene.colors[1],
        selectedTemplate.scene.colors[2],
      ],
      headingFont: selectedTemplate.scene.headingFont ?? "Fraunces",
      bodyFont: selectedTemplate.scene.bodyFont ?? "Canva Sans",
    });
    setActiveColorPicker(null);
  }, [selectedTemplateId, selectedTemplate]);

  const commitNativeColor = useCallback(() => {
    const next = nativePendingColorRef.current;
    nativePendingColorRef.current = null;
    if (!next) return;
    const targetSwatchIndex = nativeTargetSwatchIndexRef.current;
    nativeTargetSwatchIndexRef.current = null;
    setThemeSwatches((current) => {
      if (
        targetSwatchIndex === null ||
        targetSwatchIndex < 0 ||
        targetSwatchIndex >= current.length
      ) {
        return current;
      }
      const nextSwatches = [...current];
      nextSwatches[targetSwatchIndex] = next;
      if (typeof window !== "undefined") {
        localStorage.setItem(THEME_SWATCHES_KEY, JSON.stringify(nextSwatches));
      }
      return nextSwatches;
    });
    if (activeColorPicker === null) return;
    setThemeDraft((current) => {
      if (!current) return current;
      const nextColors = [...current.colors] as [string, string, string];
      nextColors[activeColorPicker] = next;
      return { ...current, colors: nextColors };
    });
  }, [activeColorPicker]);

  useEffect(() => {
    if (!isNativeColorPickerOpen) return;

    const handleWindowFocus = () => {
      // Native picker closes by either selecting or canceling; focus returns to the page.
      commitNativeColor();
      setIsNativeColorPickerOpen(false);
      if (nativeColorPickerTimeoutRef.current) {
        window.clearTimeout(nativeColorPickerTimeoutRef.current);
        nativeColorPickerTimeoutRef.current = null;
      }
    };

    window.addEventListener("focus", handleWindowFocus);
    return () => {
      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [commitNativeColor, isNativeColorPickerOpen]);
  const handleActiveSlideChange = useCallback((index: number) => {
    setActiveSlideIndex(index);
  }, []);

  const isLoadingAi = layoutMutation.isPending;
  const slideCount = slides.length;

  const refreshDrafts = useCallback(() => {
    setDrafts(getDrafts());
  }, []);

  useEffect(() => {
    refreshDrafts();
  }, [refreshDrafts]);

  const buildDraftInput = useCallback(
    (title?: string) => ({
      title,
      prompt,
      selectedTemplateId,
      slides,
      activeSlideIndex,
      socialHandle: socialHandleInput,
      requestedSlideCount,
    }),
    [activeSlideIndex, prompt, requestedSlideCount, selectedTemplateId, slides, socialHandleInput],
  );

  const saveDraft = () => {
    const saved = saveDraftAsNew(buildDraftInput());
    setActiveDraftId(saved.id);
    refreshDrafts();
    setStatus("Draft saved.");
    setError(null);
  };

  const saveTheme = () => {
    if (!selectedTemplate || !themeDraft) return;
    const themeTitle = themeDraft.title.trim() || "Custom Theme";

    if (isSelectedCustomTheme && !isCreatingTheme) {
      const nextCustomThemes = customTemplates.map((theme) =>
        theme.id === selectedTemplate.id
          ? {
              ...theme,
              title: themeTitle.slice(0, 64),
              description: theme.description || "Custom user theme.",
              scene: {
                ...theme.scene,
                colors: themeDraft.colors,
                headingFont: themeDraft.headingFont,
                bodyFont: themeDraft.bodyFont,
              },
            }
          : theme,
      );
      setCustomTemplates(nextCustomThemes);
      saveCustomThemes(nextCustomThemes);
      setStatus("Custom theme updated.");
    } else {
      const nextTheme: StarterTemplate = {
        ...selectedTemplate,
        id: `custom-theme-${Date.now()}`,
        title: themeTitle.slice(0, 64),
        description: `Custom theme based on ${selectedTemplate.title}.`,
        scene: {
          ...selectedTemplate.scene,
          colors: themeDraft.colors,
          headingFont: themeDraft.headingFont,
          bodyFont: themeDraft.bodyFont,
        },
      };
      const nextCustomThemes = [nextTheme, ...customTemplates];
      setCustomTemplates(nextCustomThemes);
      saveCustomThemes(nextCustomThemes);
      setTemplateId(nextTheme.id);
      setStatus("Theme saved as new.");
    }

    setError(null);
    setIsEditingTheme(false);
    setIsCreatingTheme(false);
  };

  const deleteSelectedTheme = () => {
    if (!isSelectedCustomTheme) return;
    const confirmed = window.confirm("Delete this custom theme? This action cannot be undone.");
    if (!confirmed) return;

    const nextCustomThemes = customTemplates.filter((theme) => theme.id !== selectedTemplateId);
    setCustomTemplates(nextCustomThemes);
    saveCustomThemes(nextCustomThemes);
    setTemplateId(STARTER_TEMPLATES[0].id);
    setIsEditingTheme(false);
    setStatus("Custom theme deleted.");
    setError(null);
  };

  const persistSwatches = useCallback((swatches: string[]) => {
    setThemeSwatches(swatches);
    if (typeof window !== "undefined") {
      localStorage.setItem(THEME_SWATCHES_KEY, JSON.stringify(swatches));
    }
  }, []);

  const applyColorToActiveSlot = useCallback((hexColor: string) => {
    if (activeColorPicker === null) return;
    setThemeDraft((current) => {
      if (!current) return current;
      const nextColors = [...current.colors] as [string, string, string];
      nextColors[activeColorPicker] = hexColor;
      return { ...current, colors: nextColors };
    });
  }, [activeColorPicker]);

  const handleSwatchSelect = useCallback((hexColor: string) => {
    applyColorToActiveSlot(hexColor);
  }, [applyColorToActiveSlot]);

  const handleNativePickerInput = useCallback((value: string) => {
    const normalized = normalizeHexColor(value);
    if (!normalized) return;
    nativePendingColorRef.current = normalized;
    const targetSwatchIndex = nativeTargetSwatchIndexRef.current;
    if (targetSwatchIndex !== null && targetSwatchIndex >= 0) {
      setThemeSwatches((current) => {
        if (targetSwatchIndex >= current.length) return current;
        const nextSwatches = [...current];
        nextSwatches[targetSwatchIndex] = normalized;
        if (typeof window !== "undefined") {
          localStorage.setItem(THEME_SWATCHES_KEY, JSON.stringify(nextSwatches));
        }
        return nextSwatches;
      });
    }
    if (activeColorPicker !== null) {
      setThemeDraft((current) => {
        if (!current) return current;
        const nextColors = [...current.colors] as [string, string, string];
        nextColors[activeColorPicker] = normalized;
        return { ...current, colors: nextColors };
      });
    }
  }, [activeColorPicker]);

  const loadDraft = (draftId: string) => {
    const draft = getDraftById(draftId);
    if (!draft) {
      setError("Draft not found.");
      setStatus(null);
      refreshDrafts();
      return;
    }
    setPrompt(draft.prompt);
    setTemplateId(draft.selectedTemplateId);
    const normalizedSlides = (draft.slides ?? []).map((slide) => {
      const candidate = slide as { layoutTemplateId?: unknown };
      const nextLayoutId =
        typeof candidate.layoutTemplateId === "string" &&
        SLIDE_LAYOUT_IDS.includes(candidate.layoutTemplateId as SlideLayoutId)
          ? (candidate.layoutTemplateId as SlideLayoutId)
          : "title-body";
      return {
        ...slide,
        layoutTemplateId: nextLayoutId,
      };
    });
    setSlides(normalizedSlides);
    const nextSlideCount = normalizedSlides.length;
    const clampedIndex = Math.min(Math.max(draft.activeSlideIndex ?? 0, 0), Math.max(nextSlideCount - 1, 0));
    setActiveSlideIndex(clampedIndex);
    setSocialHandle(draft.socialHandle ?? "");
    setSocialHandleInput(draft.socialHandle ?? "");
    setRequestedSlideCount(draft.requestedSlideCount ?? 7);
    setActiveDraftId(draft.id);
    setStatus("Draft loaded.");
    setError(null);
    setIsDraftsOpen(false);
  };

  const overwriteActiveDraft = () => {
    if (!activeDraftId) {
      setStatus("No selected draft to overwrite.");
      return;
    }
    const updated = overwriteDraft(activeDraftId, buildDraftInput());
    if (!updated) {
      setError("Could not overwrite draft.");
      setStatus(null);
      refreshDrafts();
      return;
    }
    refreshDrafts();
    setStatus("Draft overwritten.");
    setError(null);
  };

  const overwriteDraftById = (draftId: string) => {
    const updated = overwriteDraft(draftId, buildDraftInput());
    if (!updated) {
      setError("Could not overwrite draft.");
      setStatus(null);
      refreshDrafts();
      return;
    }
    setActiveDraftId(updated.id);
    refreshDrafts();
    setStatus("Draft updated from canvas.");
    setError(null);
  };

  const deleteDraftById = (draftId: string) => {
    deleteDraft(draftId);
    if (activeDraftId === draftId) {
      setActiveDraftId(null);
    }
    refreshDrafts();
    setStatus("Draft deleted.");
    setError(null);
  };

  const renameDraftById = (draftId: string, title: string) => {
    const renamed = renameDraft(draftId, title);
    if (!renamed) return;
    refreshDrafts();
    setStatus("Draft renamed.");
    setError(null);
  };

  const goPrevious = () => {
    if (!slideCount) return;
    setActiveSlideIndex((value) => Math.max(value - 1, 0));
  };

  const goNext = () => {
    if (!slideCount) return;
    setActiveSlideIndex((value) => Math.min(value + 1, slideCount - 1));
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7] px-3 py-4 md:px-5">
      <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
        <aside className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h1 className="text-xl font-semibold text-zinc-900">Carousel Studio</h1>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                Describe your topic
              </label>
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                className="h-24 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-[#7c3aed] focus:bg-white"
                placeholder="How to find in-person networking events"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                Number of slides
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={requestedSlideCount}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isNaN(value)) return;
                  setRequestedSlideCount(Math.min(12, Math.max(1, value)));
                }}
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 outline-none transition focus:border-[#7c3aed] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                Social media handle
              </label>
              <div className="flex items-center rounded-xl border border-zinc-300 bg-zinc-50 px-3 focus-within:border-[#7c3aed] focus-within:bg-white">
                <span className="mr-1 text-sm font-semibold text-zinc-500">@</span>
                <input
                  value={socialHandleInput}
                  onChange={(event) => setSocialHandleInput(event.target.value.replace(/^@+/, ""))}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    setSocialHandle(socialHandleInput.trim());
                    setStatus("Handle applied.");
                    setError(null);
                  }}
                  placeholder="helloworld"
                  className="w-full bg-transparent py-2 text-sm text-zinc-900 outline-none"
                />
              </div>
            </div>

            <ThemeCarousel
              templates={allTemplates}
              selectedTemplateId={selectedTemplateId}
              onSelect={setTemplateId}
              onCreateNew={() => {
                if (!selectedTemplate) return;
                setThemeDraft({
                  title: "Custom Theme",
                  colors: [
                    selectedTemplate.scene.colors[0],
                    selectedTemplate.scene.colors[1],
                    selectedTemplate.scene.colors[2],
                  ],
                  headingFont: selectedTemplate.scene.headingFont ?? "Fraunces",
                  bodyFont: selectedTemplate.scene.bodyFont ?? "Canva Sans",
                });
                setActiveColorPicker(null);
                setIsCreatingTheme(true);
                setIsEditingTheme(true);
              }}
              onEdit={(templateId) => {
                if (templateId !== selectedTemplateId) {
                  setTemplateId(templateId);
                }
                setIsCreatingTheme(false);
                setIsEditingTheme(true);
              }}
            />

            <button
              onClick={() => {
                setSocialHandle(socialHandleInput.trim());
                layoutMutation.mutate();
              }}
              disabled={isLoadingAi}
              className="w-full rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#9333ea] px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {layoutMutation.isPending ? "Generating..." : "Generate"}
            </button>
          </div>
        </aside>

        <section className="relative">
          <CesdkEditor
            slides={slides}
            activeSlideIndex={activeSlideIndex}
            selectedTemplate={selectedTemplate}
            onActiveSlideChange={handleActiveSlideChange}
            socialHandle={socialHandle}
          />
          <button
            onClick={goPrevious}
            disabled={activeSlideIndex === 0 || slideCount === 0}
            className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 shadow-sm disabled:opacity-40"
          >
            ←
          </button>
          <button
            onClick={goNext}
            disabled={slideCount === 0 || activeSlideIndex >= slideCount - 1}
            className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-zinc-300 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 shadow-sm disabled:opacity-40"
          >
            →
          </button>
          <div className="relative z-20 mt-3 flex items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
            <p className="text-sm font-medium text-zinc-700">
              Slide {slideCount ? activeSlideIndex + 1 : 0} / {slideCount}
            </p>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={saveDraft}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Save Draft
            </button>
            <button
              onClick={() => setIsDraftsOpen(true)}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50"
            >
              Load Drafts
            </button>
            <button
              onClick={overwriteActiveDraft}
              disabled={!activeDraftId}
              className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Overwrite
            </button>
          </div>
          {selectedTemplate && (
            <p className="mt-2 text-xs text-zinc-500">
              Current template: <span className="font-medium text-zinc-700">{selectedTemplate.title}</span>
            </p>
          )}
          {status && <p className="mt-2 text-xs text-zinc-600">{status}</p>}
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        </section>
      </div>
      <DraftsSidebar
        isOpen={isDraftsOpen}
        drafts={drafts}
        activeDraftId={activeDraftId}
        onClose={() => setIsDraftsOpen(false)}
        onLoad={loadDraft}
        onDelete={deleteDraftById}
        onRename={renameDraftById}
        onOverwriteDraft={overwriteDraftById}
        onSaveNew={saveDraft}
      />
      {isEditingTheme && themeDraft && selectedTemplate && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close theme editor"
            onClick={() => {
              setIsEditingTheme(false);
              setActiveColorPicker(null);
              setIsCreatingTheme(false);
            }}
            className="absolute inset-0 bg-black/20"
          />
          <div
            className="absolute left-4 top-6 w-[min(380px,calc(100vw-2rem))] rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xl"
            onPointerDownCapture={(event) => {
              if (activeColorPicker === null || isNativeColorPickerOpen) return;
              const target = event.target as HTMLElement | null;
              if (!target) return;
              if (target.closest("[data-theme-color-picker='true']")) return;
              setActiveColorPicker(null);
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-zinc-900">Edit theme</h3>
              <button
                type="button"
                onClick={() => {
                  setIsEditingTheme(false);
                  setActiveColorPicker(null);
                  setIsCreatingTheme(false);
                }}
                className="rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Close
              </button>
            </div>
            <p className="mb-3 text-xs text-zinc-600">
              Customize colors and fonts, then save this as a reusable theme.
            </p>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Name</label>
                <input
                  value={themeDraft.title}
                  onChange={(event) =>
                    setThemeDraft((current) => (current ? { ...current, title: event.target.value } : current))
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-[#7c3aed]"
                />
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold text-zinc-700">Colors</p>
                <div className="flex items-center gap-3">
                  {themeDraft.colors.map((color, index) => (
                    <div key={`theme-color-slot-${index}`} className="relative" data-theme-color-picker="true">
                      <button
                        type="button"
                        aria-label={`Edit color ${index + 1}`}
                        onClick={() =>
                          setActiveColorPicker((current) => (current === index ? null : (index as 0 | 1 | 2)))
                        }
                        className="h-10 w-10 rounded-full border border-zinc-200 shadow-sm"
                        style={{ backgroundColor: color }}
                      />
                      {activeColorPicker === index && (
                        <div className="absolute left-0 top-12 z-20 w-64 rounded-xl border border-zinc-200 bg-white p-3 shadow-lg">
                          <p className="mb-2 text-xs font-semibold text-zinc-700">Document colors</p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              aria-label="Add new color"
                              onClick={() => {
                                setIsNativeColorPickerOpen(true);
                                nativePendingColorRef.current = null;
                                nativeTargetSwatchIndexRef.current = themeSwatches.findIndex(
                                  (swatch) => swatch === color,
                                );
                                if (nativeColorPickerTimeoutRef.current) {
                                  window.clearTimeout(nativeColorPickerTimeoutRef.current);
                                }
                                nativeColorPickerTimeoutRef.current = window.setTimeout(() => {
                                  commitNativeColor();
                                  setIsNativeColorPickerOpen(false);
                                  nativeColorPickerTimeoutRef.current = null;
                                }, 1500);
                                customColorInputRef.current?.click();
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-zinc-300 text-lg leading-none text-zinc-700 hover:bg-zinc-50"
                            >
                              +
                            </button>
                            {themeSwatches.map((swatch) => {
                              const selected = swatch === themeDraft.colors[index];
                              return (
                                <button
                                  key={swatch}
                                  type="button"
                                  aria-label={`Use color ${swatch}`}
                                  onClick={() => handleSwatchSelect(swatch)}
                                  className={`h-8 w-8 rounded-full border ${
                                    selected ? "border-[#7c3aed] ring-2 ring-[#7c3aed]/35" : "border-zinc-200"
                                  }`}
                                  style={{ backgroundColor: swatch }}
                                />
                              );
                            })}
                          </div>
                          <input
                            ref={customColorInputRef}
                            type="color"
                            value={themeDraft.colors[index]}
                            onInput={(event) => handleNativePickerInput(event.currentTarget.value)}
                            onChange={(event) => handleNativePickerInput(event.currentTarget.value)}
                            className="sr-only"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Heading font</label>
                <select
                  value={themeDraft.headingFont}
                  onChange={(event) =>
                    setThemeDraft((current) => (current ? { ...current, headingFont: event.target.value } : current))
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-[#7c3aed]"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-zinc-700">Body font</label>
                <select
                  value={themeDraft.bodyFont}
                  onChange={(event) =>
                    setThemeDraft((current) => (current ? { ...current, bodyFont: event.target.value } : current))
                  }
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-[#7c3aed]"
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font} value={font}>
                      {font}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={saveTheme}
                className="w-full rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                {isSelectedCustomTheme && !isCreatingTheme ? "Save Changes" : "Save as New Theme"}
              </button>
              {isSelectedCustomTheme && !isCreatingTheme && (
                <button
                  type="button"
                  onClick={deleteSelectedTheme}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Delete Custom Theme
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
