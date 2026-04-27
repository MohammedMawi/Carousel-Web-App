import { NextRequest, NextResponse } from "next/server";
import { getOpenAIClient } from "@/lib/openai/client";
import { aiRequestSchema, copyResponseSchema } from "@/lib/openai/schemas";
import { assertRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    assertRateLimit(`copy:${request.headers.get("x-forwarded-for") ?? "local"}`);
    const body = aiRequestSchema.parse(await request.json());
    const client = getOpenAIClient();

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `Generate 5 short carousel copy variants from this prompt: ${body.prompt}`,
      max_output_tokens: 450,
    });

    const text = response.output_text;
    const variants = text
      .split("\n")
      .map((line) => line.replace(/^\d+[\).\s-]*/, "").trim())
      .filter(Boolean)
      .slice(0, 5);

    return NextResponse.json(copyResponseSchema.parse({ variants }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
