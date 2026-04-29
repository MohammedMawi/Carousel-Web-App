"use client";

import { create } from "zustand";

type StudioStoreState = {
  prompt: string;
  selectedTemplateId: string;
  generatedCopy: string[];
  generatedTheme: {
    palette: string[];
    fonts: string[];
  } | null;
  setPrompt: (prompt: string) => void;
  setTemplateId: (templateId: string) => void;
  setGeneratedCopy: (copy: string[]) => void;
  setGeneratedTheme: (theme: { palette: string[]; fonts: string[] } | null) => void;
};

export const useStudioStore = create<StudioStoreState>((set) => ({
  prompt: "Build a bold LinkedIn carousel about productivity for founders.",
  selectedTemplateId: "template-red-peach-pink",
  generatedCopy: [],
  generatedTheme: null,
  setPrompt: (prompt) => set({ prompt }),
  setTemplateId: (selectedTemplateId) => set({ selectedTemplateId }),
  setGeneratedCopy: (generatedCopy) => set({ generatedCopy }),
  setGeneratedTheme: (generatedTheme) => set({ generatedTheme }),
}));
