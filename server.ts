import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_ALLERGENS = new Set([
  "dairy",
  "nuts",
  "peanuts",
  "gluten",
  "soy",
  "eggs",
  "shellfish",
  "sesame",
  "mustard",
  "other",
]);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 6000,
      headers: { "User-Agent": "aistudio-build" },
    },
  });
}

const extractionSchema = {
  type: "object",
  properties: {
    foodName: {
      type: "string",
      description: "Concise name of the surplus food item(s), or empty string if unclear.",
    },
    description: {
      type: "string",
      description: "Brief additional serving, packaging, or dietary details from the message.",
    },
    quantity: {
      type: "integer",
      description: "Estimated number of portions if stated, or 0 if not mentioned.",
    },
    category: {
      type: "string",
      enum: ["veg", "non-veg", "unknown"],
      description: "Vegetarian ('veg'), non-vegetarian ('non-veg'), or 'unknown' if unclear.",
    },
    location: {
      type: "string",
      description: "Pickup location or venue if stated, or empty string if not mentioned.",
    },
    expiryTimeIso: {
      type: "string",
      description:
        "Expiry date/time resolved to ISO 8601 (YYYY-MM-DDTHH:mm) in the reference local timezone if stated, or empty string if not mentioned.",
    },
    allergenStatus: {
      type: "string",
      enum: ["known", "none-known", "unknown"],
      description:
        "Use 'known' only if likely allergens are identifiable from the food (e.g. paneer/cheese -> dairy, bread/roti/pasta -> gluten, cake -> dairy/eggs/gluten). Use 'unknown' whenever allergens cannot be confidently determined. Never mark 'none-known' unless explicitly stated as allergen-free.",
    },
    allergens: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "dairy",
          "nuts",
          "peanuts",
          "gluten",
          "soy",
          "eggs",
          "shellfish",
          "sesame",
          "mustard",
          "other",
        ],
      },
      description: "Likely allergens identified from the dish description.",
    },
    allergenNotes: {
      type: "string",
      description: "Short note explaining why allergens were flagged or need donor confirmation.",
    },
    confidenceNotes: {
      type: "string",
      description: "Short note listing any missing or ambiguous fields the donor should fill in or verify.",
    },
  },
  required: [
    "foodName",
    "description",
    "quantity",
    "category",
    "location",
    "expiryTimeIso",
    "allergenStatus",
    "allergens",
    "allergenNotes",
    "confidenceNotes",
  ],
};

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: "32kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.post("/api/extract-listing", async (req, res) => {
    try {
      const body = req.body as { message?: unknown; referenceLocalIso?: unknown };
      if (!body || typeof body.message !== "string") {
        res.status(400).json({ error: "Please provide a food description message." });
        return;
      }

      const message = body.message.trim();
      if (message.length < 3 || message.length > 1000) {
        res.status(400).json({
          error: "Food description must be between 3 and 1000 characters.",
        });
        return;
      }

      const referenceLocalIso =
        typeof body.referenceLocalIso === "string" && body.referenceLocalIso.length <= 40
          ? body.referenceLocalIso
          : new Date().toISOString().slice(0, 16);

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: "AI extraction is currently unavailable. Please enter listing details manually.",
          aiUnavailable: true,
        });
        return;
      }

      const systemInstruction = [
        "You extract structured surplus food listing fields from short donor messages for SecondServe.",
        "Return ONLY valid JSON matching the schema. Do not invent facts that are not in the message.",
        `Current local date/time reference: ${referenceLocalIso}. Resolve relative times like '4 PM' or 'till 8pm' or 'in 2 hours' to YYYY-MM-DDTHH:mm using this reference. If a stated clock time has already passed today relative to the reference, assume it means the same day only if within 30 minutes, otherwise next occurrence or leave empty if ambiguous.`,
        "If quantity is not mentioned, return 0.",
        "If category cannot be clearly determined from dish names (e.g., veg thali, paneer, dal -> veg; chicken, fish, mutton, egg curry -> non-veg), return 'unknown'.",
        "Allergen safety rule: Never assume an unknown food is allergen-free. If allergens cannot be reliably identified, set allergenStatus to 'unknown'. If common dish ingredients strongly imply allergens (e.g. thali/paneer -> dairy, wheat roti/naan/pasta -> gluten, peanut chutney -> peanuts), set allergenStatus to 'known' and list them for donor verification.",
      ].join(" ");

      const aiCallPromise = ai.interactions.create({
        model: "gemini-4-hydrogen",
        input: `Donor message: "${message}"`,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: "low",
        },
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: extractionSchema,
        },
      });

      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        setTimeout(() => reject(new Error("AI_UPSTREAM_TIMEOUT")), 7000);
      });

      const interaction = await Promise.race([aiCallPromise, timeoutPromise]);

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: "AI service returned an empty response. Please enter listing details manually.",
          aiUnavailable: true,
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const rawAllergens = Array.isArray(parsed.allergens) ? parsed.allergens : [];
      const sanitizedAllergens = rawAllergens
        .filter((item): item is string => typeof item === "string" && ALLOWED_ALLERGENS.has(item))
        .slice(0, 10);

      const rawStatus = parsed.allergenStatus;
      const allergenStatus =
        rawStatus === "known" || rawStatus === "none-known" || rawStatus === "unknown"
          ? rawStatus
          : "unknown";

      const rawCategory = parsed.category;
      const category =
        rawCategory === "veg" || rawCategory === "non-veg" ? rawCategory : null;

      const rawQty = typeof parsed.quantity === "number" ? Math.round(parsed.quantity) : 0;

      res.json({
        draft: {
          foodName: typeof parsed.foodName === "string" ? parsed.foodName.slice(0, 140) : "",
          description: typeof parsed.description === "string" ? parsed.description.slice(0, 600) : "",
          quantity: rawQty > 0 && rawQty <= 5000 ? rawQty : null,
          category,
          location: typeof parsed.location === "string" ? parsed.location.slice(0, 160) : "",
          expiryTimeLocal:
            typeof parsed.expiryTimeIso === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(parsed.expiryTimeIso)
              ? parsed.expiryTimeIso.slice(0, 16)
              : "",
          allergenStatus: allergenStatus === "none-known" ? "unknown" : allergenStatus,
          allergens: sanitizedAllergens,
          allergenNotes: typeof parsed.allergenNotes === "string" ? parsed.allergenNotes.slice(0, 200) : "",
          confidenceNotes:
            typeof parsed.confidenceNotes === "string" ? parsed.confidenceNotes.slice(0, 300) : "",
        },
      });
    } catch (err) {
      console.error("AI extraction error:", err);
      res.status(502).json({
        error: "AI extraction failed. You can enter or adjust all listing details manually.",
        aiUnavailable: true,
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`SecondServe server listening on http://localhost:${port}`);
  });
}

startServer();
