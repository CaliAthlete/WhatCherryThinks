function asObj(v: unknown): Record<string, unknown> | null {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

// Gemini's "*-latest" aliases can return 503 (high demand) or 404/429 depending
// on the API key's plan. Try reliable flash-lite models in order, with a short
// retry for transient rate-limit / capacity errors.
const FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
];

function candidateModels(): string[] {
  const configured = (process.env.GEMINI_MODEL || "")
    .split(",")
    .map((m) => m.trim().replace(/^models\//, ""))
    .filter(Boolean);
  return Array.from(new Set([...configured, ...FALLBACK_MODELS]));
}

export type GeminiResult =
  | { ok: true; text: string; model: string; finishReason: string | null }
  | { ok: false; status: number; detail: string };

export async function callGemini(
  apiKey: string,
  body: Record<string, unknown>
): Promise<GeminiResult> {
  const serialized = JSON.stringify(body);
  const failures: string[] = [];
  let lastStatus = 503;

  for (const model of candidateModels()) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: serialized,
        });

        if (!res.ok) {
          lastStatus = res.status;
          const errText = (await res.text().catch(() => "")).slice(0, 400);
          failures.push(`${model} (${res.status}): ${errText}`);
          if ([429, 500, 503].includes(res.status) && attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 400));
            continue;
          }
          break;
        }

        const geminiData: unknown = await res.json();
        const dataObj = asObj(geminiData);
        const candidates = Array.isArray(dataObj?.candidates) ? (dataObj.candidates as unknown[]) : [];
        const first = asObj(candidates[0]);
        const content = asObj(first?.content);
        const parts = Array.isArray(content?.parts) ? (content.parts as unknown[]) : [];
        const text = parts.map((p) => {
          const po = asObj(p);
          return typeof po?.text === "string" ? po.text : "";
        }).join("");
        const finishReason = typeof first?.finishReason === "string" ? first.finishReason : null;

        if (!text) {
          failures.push(`${model}: empty response (${finishReason || "no candidates"})`);
          break;
        }
        return { ok: true, text, model, finishReason };
      } catch (err: unknown) {
        lastStatus = 502;
        failures.push(`${model}: ${err instanceof Error ? err.message : String(err)}`);
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }
  }

  return { ok: false, status: lastStatus, detail: failures.join(" | ").slice(0, 1200) };
}
