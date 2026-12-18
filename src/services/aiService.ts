import type { ExtractedListingDraft } from "../types/secondserve";

export interface ExtractListingResponse {
  ok: boolean;
  draft?: ExtractedListingDraft;
  error?: string;
  aiUnavailable?: boolean;
}

function getLocalIsoNow(): string {
  const now = new Date();
  const tzOffsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - tzOffsetMs).toISOString().slice(0, 16);
}

export async function extractListingFromMessage(
  message: string,
): Promise<ExtractListingResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 14000);
  try {
    const res = await fetch("/api/extract-listing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        message,
        referenceLocalIso: getLocalIsoNow(),
      }),
    });

    const data = (await res.json()) as {
      draft?: ExtractedListingDraft;
      error?: string;
      aiUnavailable?: boolean;
    };

    if (!res.ok || !data.draft) {
      return {
        ok: false,
        error:
          data.error ||
          "AI extraction is unavailable right now. Please enter the listing details manually.",
        aiUnavailable: Boolean(data.aiUnavailable || res.status >= 500),
      };
    }

    return { ok: true, draft: data.draft };
  } catch {
    return {
      ok: false,
      error: "AI extraction timed out or could not be reached. Please enter listing details manually.",
      aiUnavailable: true,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
