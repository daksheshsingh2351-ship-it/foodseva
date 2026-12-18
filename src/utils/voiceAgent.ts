import type { AppSection } from "../components/AppShell";
import type { FoodCategory, UserRole } from "../types/secondserve";

export interface SpeechRecognitionResultItem {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionResultItem;
}

export interface SpeechRecognitionEventLike extends Event {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speakText(text: string, muted = false): void {
  if (muted || !isSpeechSynthesisSupported() || !text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    utterance.pitch = 1.0;
    utterance.lang = "en-IN";
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore synthesis errors in restricted environments
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}

export type VoiceAction =
  | { type: "navigate"; section: AppSection; spokenReply: string }
  | { type: "search_feed"; query: string; spokenReply: string }
  | { type: "filter_category"; category: "all" | FoodCategory; spokenReply: string }
  | { type: "clear_filters"; spokenReply: string }
  | { type: "read_summary"; spokenReply: string }
  | { type: "draft_listing"; message: string; spokenReply: string }
  | { type: "verify_code"; code: string; spokenReply: string }
  | { type: "sign_out"; spokenReply: string }
  | { type: "help"; spokenReply: string }
  | { type: "unknown"; spokenReply: string };

export interface VoiceSummaryContext {
  role: UserRole;
  activeListingsCount: number;
  portionsAvailable: number;
  activeClaimsCount: number;
  mealsCollected: number;
}

export function parseVoiceCommand(
  rawTranscript: string,
  ctx: VoiceSummaryContext,
): VoiceAction {
  const text = rawTranscript.trim();
  const lower = text.toLowerCase();

  if (!lower) {
    return {
      type: "unknown",
      spokenReply: "I didn't catch that. Try saying 'open food feed' or 'show impact'.",
    };
  }

  // Sign out
  if (/\b(sign\s*out|log\s*out|logout)\b/.test(lower)) {
    return {
      type: "sign_out",
      spokenReply: "Signing you out of SecondServe.",
    };
  }

  // Help
  if (/\b(help|what can you do|commands|madad)\b/.test(lower)) {
    return {
      type: "help",
      spokenReply:
        ctx.role === "donor"
          ? "You can say: post surplus food, open my listings, verify pickup, show impact, or dictate a food listing."
          : "You can say: open food feed, show my claims, search paneer, show veg only, clear filters, or read summary.",
    };
  }

  // Summary / status
  if (/\b(summary|status|how many|kitna|report|overview)\b/.test(lower)) {
    if (ctx.role === "donor") {
      return {
        type: "read_summary",
        spokenReply: `There are ${ctx.activeListingsCount} active surplus batches with ${ctx.portionsAvailable} portions open, and ${ctx.mealsCollected} verified meals rescued so far.`,
      };
    }
    return {
      type: "read_summary",
      spokenReply: `There are ${ctx.activeListingsCount} active food listings with ${ctx.portionsAvailable} portions available, and you have ${ctx.activeClaimsCount} active reservations.`,
    };
  }

  // Pickup code spoken directly (e.g. "verify SS-4M8K2P" or "code SS 4M8K2P")
  const codeMatch = text.toUpperCase().match(/SS[\s\-]?([A-Z0-9]{6})/);
  if (codeMatch && ctx.role === "donor") {
    const code = `SS-${codeMatch[1]}`;
    return {
      type: "verify_code",
      code,
      spokenReply: `Opening Verify Pickup with code ${code}.`,
    };
  }

  // Navigation commands
  if (/\b(impact|dashboard|stats|leaderboard|analytics)\b/.test(lower)) {
    return {
      type: "navigate",
      section: "impact",
      spokenReply: "Opening the Rescue Impact Dashboard.",
    };
  }

  if (ctx.role === "donor") {
    if (/\b(create|post|add|new listing|surplus|donate|banana|daalna)\b/.test(lower)) {
      return {
        type: "navigate",
        section: "create-listing",
        spokenReply: "Opening Create Surplus Listing.",
      };
    }
    if (/\b(my listings|listings|batches|manage)\b/.test(lower)) {
      return {
        type: "navigate",
        section: "my-listings",
        spokenReply: "Opening My Listings.",
      };
    }
    if (/\b(verify|pickup|code|handoff|collect)\b/.test(lower)) {
      return {
        type: "navigate",
        section: "verify-pickup",
        spokenReply: "Opening Verify Pickup Code.",
      };
    }
  } else {
    if (/\b(claims|reservations|my claims|tickets|pickup code)\b/.test(lower)) {
      return {
        type: "navigate",
        section: "my-claims",
        spokenReply: "Opening your reserved claims.",
      };
    }
    if (/\b(feed|browse|food|meals|available)\b/.test(lower)) {
      return {
        type: "navigate",
        section: "feed",
        spokenReply: "Opening the live Food Feed.",
      };
    }
  }

  // Feed filters (claimer)
  if (ctx.role === "claimer") {
    if (/\b(clear|reset)\s*(filter|filters|search)?\b/.test(lower)) {
      return {
        type: "clear_filters",
        spokenReply: "Cleared all food feed filters.",
      };
    }
    if (/\b(non[\s-]?veg|non vegetarian|chicken|meat|egg)\b/.test(lower)) {
      return {
        type: "filter_category",
        category: "non-veg",
        spokenReply: "Filtering feed to Non-Vegetarian listings.",
      };
    }
    if (/\b(veg only|vegetarian|veg)\b/.test(lower)) {
      return {
        type: "filter_category",
        category: "veg",
        spokenReply: "Filtering feed to Vegetarian listings.",
      };
    }
    const searchMatch = lower.match(/(?:search|find|look for|filter by)\s+(.+)/);
    if (searchMatch && searchMatch[1]?.trim()) {
      const q = searchMatch[1].trim();
      return {
        type: "search_feed",
        query: q,
        spokenReply: `Searching the food feed for ${q}.`,
      };
    }
  }

  // Donor dictation fallback: if donor speaks a food quantity/dish phrase, send to Create Listing
  if (
    ctx.role === "donor" &&
    (/\d+/.test(lower) || /\b(thali|rice|pulao|roti|bread|curry|meals|portions|plates|boxes)\b/.test(lower))
  ) {
    return {
      type: "draft_listing",
      message: text,
      spokenReply: "I've added your spoken description to Create Listing.",
    };
  }

  return {
    type: "unknown",
    spokenReply:
      ctx.role === "donor"
        ? "Try saying 'post surplus food', 'my listings', 'verify pickup', or 'show impact'."
        : "Try saying 'open food feed', 'show my claims', 'veg only', or 'show impact'.",
  };
}
