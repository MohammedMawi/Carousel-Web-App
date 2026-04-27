"use client";

import { useMutation } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { STARTER_TEMPLATES } from "@/lib/templates/starter-template";
import { toSlideSuggestions, toStyleNotes } from "@/lib/cesdk/scene-mutations";
import { useStudioStore } from "@/store/studio-store";

const CesdkEditor = dynamic(
  () => import("@/components/editor/cesdk-editor").then((mod) => mod.CesdkEditor),
  { ssr: false },
);

type LayoutResult = {
  pageTitle: string;
  slideOutline: string[];
  visualDirection: string;
};

type ThemeResult = {
  palette: string[];
  fonts: string[];
  styleNotes: string;
};

const DRAFT_KEY = "carousel-studio-draft";

export function StudioShell() {
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const {
    prompt,
    selectedTemplateId,
    generatedCopy,
    generatedTheme,
    setPrompt,
    setTemplateId,
    setGeneratedCopy,
    setGeneratedTheme,
  } = useStudioStore();

  const copyMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/ai/copy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!response.ok) throw new Error("Copy generation failed");
      return (await response.json()) as { variants: string[] };
    },
    onSuccess: (data) => {
      setGeneratedCopy(data.variants);
      setError(null);
    },
    onError: (err) => setError((err as Error).message),
  });

  const layoutMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/ai/layout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!response.ok) throw new Error("Layout generation failed");
      return (await response.json()) as LayoutResult;
    },
    onSuccess: (data) => {
      setNotes(toSlideSuggestions(data));
      setError(null);
    },
    onError: (err) => setError((err as Error).message),
  });

  const themeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch("/api/ai/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (!response.ok) throw new Error("Theme generation failed");
      return (await response.json()) as ThemeResult;
    },
    onSuccess: (data) => {
      setGeneratedTheme({ palette: data.palette, fonts: data.fonts });
      setNotes((prev) => [...prev, ...toStyleNotes(data)]);
      setError(null);
    },
    onError: (err) => setError((err as Error).message),
  });

  const selectedTemplate = useMemo(
    () => STARTER_TEMPLATES.find((item) => item.id === selectedTemplateId),
    [selectedTemplateId],
  );

  const saveDraft = () => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ prompt, selectedTemplateId, generatedCopy, generatedTheme, notes }),
    );
    setError("Draft saved locally.");
  };

  const loadDraft = () => {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      setError("No local draft found.");
      return;
    }
    const draft = JSON.parse(raw) as {
      prompt: string;
      selectedTemplateId: string;
      generatedCopy: string[];
      generatedTheme: { palette: string[]; fonts: string[] } | null;
      notes: string[];
    };
    setPrompt(draft.prompt);
    setTemplateId(draft.selectedTemplateId);
    setGeneratedCopy(draft.generatedCopy);
    setGeneratedTheme(draft.generatedTheme);
    setNotes(draft.notes);
    setError("Draft loaded.");
  };

  return (
    <div className="grid min-h-screen grid-cols-[300px_1fr_320px] gap-4 bg-zinc-50 p-4">
      <aside className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-zinc-900">Prompt + Templates</h2>
        <textarea
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          className="h-24 w-full rounded-md border border-zinc-300 p-2 text-sm"
        />
        <div className="space-y-2">
          {STARTER_TEMPLATES.map((template) => (
            <button
              key={template.id}
              onClick={() => setTemplateId(template.id)}
              className="w-full rounded-md border border-zinc-200 p-2 text-left text-sm hover:bg-zinc-50"
            >
              <p className="font-medium">{template.title}</p>
              <p className="text-xs text-zinc-500">{template.description}</p>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => copyMutation.mutate()}
            className="rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white"
          >
            Generate Copy
          </button>
          <button
            onClick={() => layoutMutation.mutate()}
            className="rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium"
          >
            Suggest Layout
          </button>
          <button
            onClick={() => themeMutation.mutate()}
            className="rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium"
          >
            Suggest Theme
          </button>
        </div>
      </aside>

      <section>
        <CesdkEditor />
      </section>

      <aside className="space-y-4 rounded-lg border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-zinc-900">Studio Output</h2>
        <p className="text-xs text-zinc-500">
          Template: <span className="font-medium">{selectedTemplate?.title ?? "None"}</span>
        </p>
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Copy</h3>
          <ul className="space-y-1 text-sm text-zinc-700">
            {generatedCopy.map((item) => (
              <li key={item}>- {item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Theme</h3>
          <pre className="rounded-md bg-zinc-100 p-2 text-xs text-zinc-700">
            {JSON.stringify(generatedTheme, null, 2)}
          </pre>
        </div>
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Notes</h3>
          <ul className="space-y-1 text-sm text-zinc-700">
            {notes.map((note) => (
              <li key={note}>- {note}</li>
            ))}
          </ul>
        </div>
        <div className="flex gap-2">
          <button
            onClick={saveDraft}
            className="rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium"
          >
            Save Draft
          </button>
          <button
            onClick={loadDraft}
            className="rounded-md border border-zinc-300 px-3 py-2 text-xs font-medium"
          >
            Load Draft
          </button>
        </div>
        <a
          href="/api/export?format=json"
          className="inline-block rounded-md bg-zinc-900 px-3 py-2 text-xs font-medium text-white"
        >
          Export Metadata
        </a>
        {error && <p className="text-xs text-zinc-600">{error}</p>}
      </aside>
    </div>
  );
}
