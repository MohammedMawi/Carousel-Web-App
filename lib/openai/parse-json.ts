export function parseModelJson(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const payload = fenced?.[1] ?? trimmed;
  return JSON.parse(payload);
}
