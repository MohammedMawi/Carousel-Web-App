import { NextRequest, NextResponse } from "next/server";
import { getOpenAIClient } from "@/lib/openai/client";
import { aiRequestSchema, themeResponseSchema } from "@/lib/openai/schemas";
import { parseModelJson } from "@/lib/openai/parse-json";
import { assertRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    assertRateLimit(`theme:${request.headers.get("x-forwarded-for") ?? "local"}`);
    const body = aiRequestSchema.parse(await request.json());
    const client = getOpenAIClient();

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `Return JSON with palette(5 hex colors), fonts(2 web-safe names), styleNotes for this brand prompt: ${body.prompt}`,
      max_output_tokens: 420,
    });

    const parsed = parseModelJson(response.output_text);
    return NextResponse.json(themeResponseSchema.parse(parsed));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
