import { z } from "zod";
import { SLIDE_LAYOUT_IDS } from "@/lib/layouts/slide-layouts";

export const aiRequestSchema = z.object({
  prompt: z.string().min(8).max(600),
});

export const layoutRequestSchema = aiRequestSchema.extend({
  slideCount: z.number().int().min(1).max(12),
});

export const copyResponseSchema = z.object({
  variants: z.array(z.string()).min(3).max(8),
});

export const layoutResponseSchema = z.object({
  pageTitle: z.string(),
  slideOutline: z
    .array(
      z.object({
        header: z.string(),
        body: z.string(),
        layoutTemplateId: z.enum(SLIDE_LAYOUT_IDS),
      }),
    )
    .min(0)
    .max(12),
  visualDirection: z.string(),
});

export const themeResponseSchema = z.object({
  palette: z.array(z.string()).length(5),
  fonts: z.array(z.string()).length(2),
  styleNotes: z.string(),
});
