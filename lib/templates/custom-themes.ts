"use client";

import type { StarterTemplate } from "@/lib/templates/starter-template";

const CUSTOM_THEMES_KEY = "carousel-studio-custom-themes-v1";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isValidHex(value: unknown) {
  return typeof value === "string" && /^#([A-Fa-f0-9]{6})$/.test(value);
}

function normalizeTheme(value: unknown): StarterTemplate | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<StarterTemplate>;
  if (typeof candidate.id !== "string") return null;
  if (typeof candidate.title !== "string") return null;
  if (!candidate.scene || typeof candidate.scene !== "object") return null;
  const scene = candidate.scene as Partial<StarterTemplate["scene"]>;
  if (
    typeof scene.width !== "number" ||
    typeof scene.height !== "number" ||
    typeof scene.headline !== "string" ||
    typeof scene.body !== "string" ||
    !Array.isArray(scene.colors) ||
    scene.colors.length < 3
  ) {
    return null;
  }
  const [background, text, accent] = scene.colors;
  if (!isValidHex(background) || !isValidHex(text) || !isValidHex(accent)) return null;

  return {
    id: candidate.id,
    title: candidate.title.trim().slice(0, 64) || "Custom Theme",
    description:
      typeof candidate.description === "string" && candidate.description.trim()
        ? candidate.description.trim().slice(0, 160)
        : "Custom user theme.",
    scene: {
      width: scene.width,
      height: scene.height,
      headline: scene.headline,
      body: scene.body,
      colors: [background, text, accent],
      headingFont:
        typeof scene.headingFont === "string" && scene.headingFont.trim()
          ? scene.headingFont.trim()
          : "Fraunces",
      bodyFont:
        typeof scene.bodyFont === "string" && scene.bodyFont.trim() ? scene.bodyFont.trim() : "Canva Sans",
    },
  };
}

export function getCustomThemes() {
  if (!canUseStorage()) return [] as StarterTemplate[];
  const raw = localStorage.getItem(CUSTOM_THEMES_KEY);
  if (!raw) return [] as StarterTemplate[];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [] as StarterTemplate[];
    return parsed.map(normalizeTheme).filter(Boolean) as StarterTemplate[];
  } catch {
    return [] as StarterTemplate[];
  }
}

export function saveCustomThemes(themes: StarterTemplate[]) {
  if (!canUseStorage()) return;
  localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(themes));
}

