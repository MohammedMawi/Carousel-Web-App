import { z } from "zod";

export const aiRequestSchema = z.object({
  prompt: z.string().min(8).max(600),
});

export const copyResponseSchema = z.object({
  variants: z.array(z.string()).min(3).max(8),
});

export const layoutResponseSchema = z.object({
  pageTitle: z.string(),
  slideOutline: z.array(z.string()).min(4).max(8),
  visualDirection: z.string(),
});

export const themeResponseSchema = z.object({
  palette: z.array(z.string()).length(5),
  fonts: z.array(z.string()).length(2),
  styleNotes: z.string(),
});
