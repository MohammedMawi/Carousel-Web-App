import { NextRequest, NextResponse } from "next/server";
import { STARTER_TEMPLATES } from "@/lib/templates/starter-template";

export async function GET(request: NextRequest) {
  const format = request.nextUrl.searchParams.get("format");
  if (format !== "json") {
    return NextResponse.json({ error: "Only ?format=json is supported in MVP." }, { status: 400 });
  }

  return NextResponse.json({
    exportedAt: new Date().toISOString(),
    templates: STARTER_TEMPLATES,
    note: "This endpoint is the phase-1 export metadata placeholder.",
  });
}
