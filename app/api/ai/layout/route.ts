import { NextRequest, NextResponse } from "next/server";
import { getOpenAIClient } from "@/lib/openai/client";
import { aiRequestSchema, layoutResponseSchema } from "@/lib/openai/schemas";
import { parseModelJson } from "@/lib/openai/parse-json";
import { assertRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    assertRateLimit(`layout:${request.headers.get("x-forwarded-for") ?? "local"}`);
    const body = aiRequestSchema.parse(await request.json());
    const client = getOpenAIClient();

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `Return JSON with keys pageTitle, slideOutline(array of 5), visualDirection for: ${body.prompt}`,
      max_output_tokens: 500,
    });

    const parsed = parseModelJson(response.output_text);
    return NextResponse.json(layoutResponseSchema.parse(parsed));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
