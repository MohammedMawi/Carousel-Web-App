import { NextRequest, NextResponse } from "next/server";
import { SLIDE_LAYOUT_IDS } from "@/lib/layouts/slide-layouts";
import { getOpenAIClient } from "@/lib/openai/client";
import { layoutRequestSchema, layoutResponseSchema } from "@/lib/openai/schemas";
import { parseModelJson } from "@/lib/openai/parse-json";
import { assertRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    assertRateLimit(`layout:${request.headers.get("x-forwarded-for") ?? "local"}`);
    const body = layoutRequestSchema.parse(await request.json());
    const client = getOpenAIClient();
    const outlineCount = Math.max(body.slideCount - 1, 0);

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `Return valid JSON only with keys pageTitle, slideOutline, visualDirection.
- pageTitle: string for the cover slide
- slideOutline: array with exactly ${outlineCount} objects (one per remaining slide).
  Each object must contain:
  - header: specific and content-rich (never "Slide 1", "Point 2", etc.)
  - body: concise supporting body text, no more than 20 words
  - layoutTemplateId: one of ${SLIDE_LAYOUT_IDS.join(", ")}
- visualDirection: short style direction string

Prompt: ${body.prompt}`,
      max_output_tokens: 500,
    });

    const parsed = layoutResponseSchema.parse(parseModelJson(response.output_text));
    const normalizedOutline = [...parsed.slideOutline]
      .map((item, index) => ({
        header: item.header.trim() || `Key Insight ${index + 2}`,
        body: item.body.trim() || "Add one clear supporting detail.",
        layoutTemplateId: item.layoutTemplateId,
      }))
      .filter((item) => item.header.length > 0)
      .slice(0, outlineCount);

    while (normalizedOutline.length < outlineCount) {
      const fallbackLayout = SLIDE_LAYOUT_IDS[normalizedOutline.length % SLIDE_LAYOUT_IDS.length];
      normalizedOutline.push({
        header: `Key Insight ${normalizedOutline.length + 2}`,
        body: "Add one clear supporting detail.",
        layoutTemplateId: fallbackLayout,
      });
    }

    return NextResponse.json({
      pageTitle: parsed.pageTitle.trim() || "Cover Slide",
      slideOutline: normalizedOutline,
      visualDirection: parsed.visualDirection,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
