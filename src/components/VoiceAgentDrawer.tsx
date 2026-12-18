import React, { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  MessageSquareText,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { AppSection } from "./AppShell";
import type { UserRole } from "../types/secondserve";
import {
  getSpeechRecognitionCtor,
  parseVoiceCommand,
  type SpeechRecognitionLike,
  type VoiceAction,
  type VoiceSummaryContext,
} from "../utils/voiceAgent";

interface ChatTurn {
  id: string;
  sender: "user" | "assistant";
  text: string;
}

interface VoiceAgentDrawerProps {
  role: UserRole;
  summaryContext: VoiceSummaryContext;
  onExecuteAction: (action: VoiceAction) => void;
}

export const VoiceAgentDrawer: React.FC<VoiceAgentDrawerProps> = ({
  role,
  summaryContext,
  onExecuteAction,
}) => {
  const [open, setOpen] = useState(false);
  const [liveMode, setLiveMode] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speechLang, setSpeechLang] = useState<"en-IN" | "hi-IN" | "mr-IN" | "gu-IN">("en-IN");
  const [manualInput, setManualInput] = useState("");
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: "welcome",
      sender: "assistant",
      text:
        role === "donor"
          ? "Namaste! Speak or type in English, Hindi, Marathi, or Gujarati—e.g. '40 veg thalis at Hall B' or 'verify pickup'."
          : role === "admin"
            ? "Trust Admin Assistant ready. Ask for network summary, 3D Mumbai map, or Trust Console."
            : "Namaste! Speak or type in English, Hindi, Marathi, or Gujarati—e.g. 'veg khana dikhao', 'open 3D map', or 'my claims'.",
    },
  ]);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const liveModeRef = useRef(liveMode);
  liveModeRef.current = liveMode;

  const stopGeminiAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.src = "";
      activeAudioRef.current = null;
    }
    setSpeaking(false);
  };

  const playGeminiVoice = async (text: string, onEnd?: () => void) => {
    if (muted || !text.trim()) {
      onEnd?.();
      return;
    }
    stopGeminiAudio();
    try {
      const res = await fetch("/api/voice-tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) {
        onEnd?.();
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        audioBase64?: string;
        mimeType?: string;
      };
      if (!data.ok || !data.audioBase64) {
        onEnd?.();
        return;
      }
      const audio = new Audio(`data:${data.mimeType || "audio/wav"};base64,${data.audioBase64}`);
      activeAudioRef.current = audio;
      setSpeaking(true);
      audio.onended = () => {
        setSpeaking(false);
        activeAudioRef.current = null;
        onEnd?.();
      };
      audio.onerror = () => {
        setSpeaking(false);
        activeAudioRef.current = null;
        onEnd?.();
      };
      await audio.play();
    } catch {
      setSpeaking(false);
      onEnd?.();
    }
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  const stopMediaRecorder = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (audioStreamRef.current) {
      for (const track of audioStreamRef.current.getTracks()) track.stop();
      audioStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopMediaRecorder();
      stopGeminiAudio();
    };
  }, []);

  const applyIntentResponse = (
    i: {
      actionType: string;
      section: string;
      query: string;
      category: string;
      code: string;
      draftMessage: string;
      replyLang?: string;
      spokenReply: string;
    },
    reply: string,
  ) => {
    if (i.actionType === "navigate" && i.section && i.section !== "none") {
      onExecuteAction({
        type: "navigate",
        section: i.section as AppSection,
        spokenReply: reply,
      });
    } else if (i.actionType === "search_feed" && i.query) {
      onExecuteAction({ type: "search_feed", query: i.query, spokenReply: reply });
    } else if (
      i.actionType === "filter_category" &&
      (i.category === "all" || i.category === "veg" || i.category === "non-veg")
    ) {
      onExecuteAction({
        type: "filter_category",
        category: i.category,
        spokenReply: reply,
      });
    } else if (i.actionType === "clear_filters") {
      onExecuteAction({ type: "clear_filters", spokenReply: reply });
    } else if (i.actionType === "draft_listing" && i.draftMessage) {
      onExecuteAction({
        type: "draft_listing",
        message: i.draftMessage,
        spokenReply: reply,
      });
    } else if (i.actionType === "verify_code" && i.code) {
      onExecuteAction({ type: "verify_code", code: i.code, spokenReply: reply });
    } else if (i.actionType === "sign_out") {
      onExecuteAction({ type: "sign_out", spokenReply: reply });
    }
  };

  const startGeminiAudioRecorder = async () => {
    setSpeechError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setSpeechError("Microphone recording is unavailable here. Please type your message below.");
      return;
    }

    try {
      stopGeminiAudio();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      audioChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        setListening(false);
        for (const track of stream.getTracks()) track.stop();
        audioStreamRef.current = null;

        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size < 400) return;

        setThinking(true);
        try {
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = typeof reader.result === "string" ? reader.result : "";
              resolve(result.split(",")[1] ?? "");
            };
            reader.onerror = () => reject(new Error("Read error"));
            reader.readAsDataURL(blob);
          });

          const res = await fetch("/api/voice-audio", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: blob.type || "audio/webm",
              role,
              context: summaryContext,
            }),
          });

          if (res.ok) {
            const data = (await res.json()) as {
              ok?: boolean;
              intent?: {
                transcript?: string;
                actionType: string;
                section: string;
                query: string;
                category: string;
                code: string;
                draftMessage: string;
                replyLang?: string;
                spokenReply: string;
              };
            };
            if (data.ok && data.intent) {
              const i = data.intent;
              const userText = i.transcript?.trim() || "(Voice message)";
              const reply = i.spokenReply || "Done.";
              setMessages((prev) => [
                ...prev,
                { id: `u-${Date.now()}`, sender: "user", text: userText },
                { id: `a-${Date.now() + 1}`, sender: "assistant", text: reply },
              ]);
              applyIntentResponse(i, reply);
              if (i.replyLang === "en-IN" || i.replyLang === "hi-IN" || i.replyLang === "mr-IN" || i.replyLang === "gu-IN") {
                setSpeechLang(i.replyLang);
              }
              setThinking(false);
              void playGeminiVoice(reply);
              return;
            }
          }
          setSpeechError("Could not process voice audio. Please try again or type below.");
        } catch {
          setSpeechError("Could not process voice audio. Please type below.");
        } finally {
          setThinking(false);
        }
      };

      recorder.start();
      setListening(true);
    } catch {
      setListening(false);
      setSpeechError("Microphone permission denied. Allow mic access or type below.");
    }
  };

  const startListening = () => {
    setSpeechError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      void startGeminiAudioRecorder();
      return;
    }

    try {
      stopGeminiAudio();
      const recognition = new Ctor();
      recognition.lang = speechLang;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const spoken = event.results[0]?.[0]?.transcript?.trim() ?? "";
        if (spoken) {
          void handleCommandText(spoken);
        }
      };

      recognition.onerror = (event) => {
        setListening(false);
        if (event.error === "network" || event.error === "service-not-allowed") {
          // Automatic fallback to MediaRecorder + Gemini /api/voice-audio
          void startGeminiAudioRecorder();
          return;
        }
        if (event.error === "not-allowed") {
          setLiveMode(false);
          setSpeechError("Microphone access denied. Allow mic permission or type below.");
        } else if (event.error !== "aborted" && event.error !== "no-speech") {
          setSpeechError(`Voice input error (${event.error}).`);
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      void startGeminiAudioRecorder();
    }
  };

  const handleCommandText = async (rawText: string) => {
    const cleaned = rawText.trim();
    if (!cleaned) return;

    const userTurn: ChatTurn = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: cleaned,
    };
    const nextHistory = [...messages.slice(-4), userTurn];
    setMessages((prev) => [...prev, userTurn]);
    setThinking(true);

    const finishReply = (replyText: string) => {
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, sender: "assistant", text: replyText },
      ]);
      setThinking(false);
      void playGeminiVoice(replyText, () => {
        if (liveModeRef.current) {
          startListening();
        }
      });
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 13000);
      const res = await fetch("/api/voice-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          transcript: cleaned,
          role,
          history: nextHistory,
          context: summaryContext,
        }),
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          intent?: {
            actionType: string;
            section: string;
            query: string;
            category: string;
            code: string;
            draftMessage: string;
            replyLang?: string;
            spokenReply: string;
          };
        };
        if (data.ok && data.intent) {
          const i = data.intent;
          const reply = i.spokenReply || "Done.";

          if (i.actionType === "navigate" && i.section && i.section !== "none") {
            onExecuteAction({
              type: "navigate",
              section: i.section as AppSection,
              spokenReply: reply,
            });
          } else if (i.actionType === "search_feed" && i.query) {
            onExecuteAction({ type: "search_feed", query: i.query, spokenReply: reply });
          } else if (
            i.actionType === "filter_category" &&
            (i.category === "all" || i.category === "veg" || i.category === "non-veg")
          ) {
            onExecuteAction({
              type: "filter_category",
              category: i.category,
              spokenReply: reply,
            });
          } else if (i.actionType === "clear_filters") {
            onExecuteAction({ type: "clear_filters", spokenReply: reply });
          } else if (i.actionType === "draft_listing" && i.draftMessage) {
            onExecuteAction({
              type: "draft_listing",
              message: i.draftMessage,
              spokenReply: reply,
            });
          } else if (i.actionType === "verify_code" && i.code) {
            onExecuteAction({ type: "verify_code", code: i.code, spokenReply: reply });
          } else if (i.actionType === "sign_out") {
            onExecuteAction({ type: "sign_out", spokenReply: reply });
          }

          if (i.replyLang === "en-IN" || i.replyLang === "hi-IN" || i.replyLang === "mr-IN" || i.replyLang === "gu-IN") {
            setSpeechLang(i.replyLang);
          }
          finishReply(reply);
          return;
        }
      }
    } catch {
      // Fallback to local deterministic parser
    }

    const action = parseVoiceCommand(cleaned, summaryContext);
    onExecuteAction(action);
    finishReply(action.spokenReply);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    const text = manualInput;
    setManualInput("");
    void handleCommandText(text);
  };

  const quickCommands =
    role === "donor"
      ? ["Post surplus food", "My listings", "Verify pickup", "Read summary"]
      : role === "admin"
        ? ["Trust Console", "3D Mumbai map", "Impact stats"]
        : ["Open 3D map", "Veg only", "My claims", "Read summary"];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open SecondServe AI Chatbot"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center justify-center gap-2 w-11 h-11 lg:w-auto lg:h-auto lg:px-4 lg:py-3 rounded-full text-xs font-semibold text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] border border-emerald-950/20 shadow-lg cursor-pointer"
        >
          <MessageSquareText className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden lg:inline">Live AI Assistant</span>
        </button>
      )}

      {open && (
        <aside
          aria-label="SecondServe Live AI Chatbot"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-[var(--color-surface)] border border-[var(--color-border-strong)] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[540px]"
        >
          <div className="px-4 py-3 bg-[var(--color-primary)] text-white flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AudioLines
                className={`w-4 h-4 shrink-0 ${listening ? "animate-pulse text-[var(--color-accent)]" : ""}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold leading-tight">
                  SecondServe Live Assistant
                </p>
                <p className="text-[11px] text-stone-200 leading-tight">
                  {listening
                    ? "Listening..."
                    : thinking
                      ? "Thinking..."
                      : speaking
                        ? "Speaking (Gemini Voice)..."
                        : "Gemini Live Voice · Kore"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  setMuted(next);
                  if (next) stopGeminiAudio();
                }}
                aria-label={muted ? "Unmute Gemini voice" : "Mute Gemini voice"}
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiveMode(false);
                  recognitionRef.current?.abort();
                  setListening(false);
                  stopGeminiAudio();
                  setOpen(false);
                }}
                aria-label="Close AI Chatbot"
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Gemini Live-Style Voice Orb & Captions */}
          <div className="px-4 py-3 bg-gradient-to-b from-[var(--color-surface)] to-[var(--color-canvas)] border-b border-[var(--color-border)] flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (listening) {
                  setLiveMode(false);
                  recognitionRef.current?.stop();
                  stopMediaRecorder();
                  setListening(false);
                } else {
                  setLiveMode(true);
                  startListening();
                }
              }}
              aria-label={listening ? "Stop Gemini Live voice" : "Tap to talk"}
              className={`relative w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all ${
                listening
                  ? "bg-[var(--color-accent)] text-white ring-4 ring-orange-200 animate-pulse"
                  : thinking
                    ? "bg-[var(--color-primary)] text-white ring-4 ring-emerald-200 animate-pulse"
                    : "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--color-text)]">
                {listening
                  ? "Listening — tap mic when done"
                  : thinking
                    ? "Thinking & preparing reply..."
                    : "Tap the mic orb to talk live"}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                {messages[messages.length - 1]?.text}
              </p>
            </div>
          </div>

          {/* Chat Transcript */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[var(--color-canvas)] min-h-[170px]"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-lg text-xs leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[var(--color-primary)] text-white"
                      : "bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)]"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="text-[11px] text-[var(--color-text-muted)] italic px-1">
                Processing request...
              </div>
            )}
          </div>

          <div className="p-3 border-t border-[var(--color-border)] bg-[var(--color-surface)] space-y-2.5">
            {speechError && (
              <p className="text-[11px] text-[var(--color-warning)] bg-[var(--color-warning-soft)] border border-amber-200 px-2.5 py-1.5 rounded">
                {speechError}
              </p>
            )}

            <div className="flex flex-wrap gap-1.5">
              {quickCommands.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => void handleCommandText(cmd)}
                  className="px-2 py-1 text-[11px] font-medium bg-[var(--color-canvas)] hover:bg-[var(--color-primary-soft)] border border-[var(--color-border)] rounded cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-primary)]"
                >
                  {cmd}
                </button>
              ))}
            </div>

            <form onSubmit={handleManualSubmit} className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (listening) {
                    setLiveMode(false);
                    recognitionRef.current?.stop();
                    stopMediaRecorder();
                    setListening(false);
                  } else {
                    setLiveMode(true);
                    startListening();
                  }
                }}
                aria-label={listening ? "Stop voice mode" : "Start live voice mode"}
                className={`p-2 rounded-md border cursor-pointer shrink-0 ${
                  listening
                    ? "bg-[var(--color-danger)] text-white border-[var(--color-danger)] animate-pulse"
                    : "bg-[var(--color-primary-soft)] text-[var(--color-primary)] border-emerald-200"
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder="Speak or type (EN/HI/MR/GU)..."
                aria-label="Message AI Assistant"
                className="flex-1 px-3 py-2 text-xs bg-[var(--color-canvas)] border border-[var(--color-border)] rounded-md text-[var(--color-text)]"
              />

              <button
                type="submit"
                disabled={thinking}
                aria-label="Send message"
                className="p-2 text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60 rounded-md cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
              <ShieldCheck className="w-3 h-3 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              <span>Role-isolated · Personal contacts &amp; credentials protected</span>
            </div>
          </div>
        </aside>
      )}
    </>
  );
};
