import { GoogleGenAI, Type } from "@google/genai";
import { buildFallbackExplanation } from "./fallback";
import {
  ALLOWED_AGE_GROUPS,
  ALLOWED_CARE_REQUIREMENTS,
  ALLOWED_DEPARTMENT_IDS,
  ALLOWED_ISOLATION_TYPES,
  sanitizeParsedNote,
  type ExplainRequest,
  type SanitizedParsedNote,
} from "./schemas";

const GEMINI_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 10_000;

export function isGeminiConfigured(): boolean {
  const enabled = process.env.GEMINI_ENABLED?.trim().toLowerCase() === "true";
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return enabled && Boolean(apiKey) && apiKey !== "change-me";
}

function withTimeout<T>(promise: Promise<T>, ms = TIMEOUT_MS): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error("Gemini request timed out.")), ms);
    }),
  ]);
}

export interface ExplainResult {
  explanation: string;
  source: "gemini" | "fallback";
}

export async function explainRecommendationWithGemini(
  input: ExplainRequest,
): Promise<ExplainResult> {
  if (!isGeminiConfigured()) {
    return {
      explanation: buildFallbackExplanation(input),
      source: "fallback",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const structuredContext = {
      bedCode: input.bedCode,
      departmentName: input.departmentName,
      patientId: input.recommendation.patientId,
      score: input.recommendation.score,
      confidence: input.recommendation.confidence,
      factors: input.recommendation.factors,
      warnings: input.recommendation.warnings,
      excludedReasons: input.excludedReasons,
      staffQuestion: input.question ?? null,
    };

    const response = await withTimeout(
      ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: JSON.stringify(structuredContext),
        config: {
          systemInstruction:
            "You explain hospital bed-scoring results to staff. Write 3 to 5 plain-English sentences. " +
            "Use ONLY the structured factors, warnings, and excludedReasons provided. " +
            "Do NOT add any facts not present in the input. Do NOT give clinical advice. " +
            "NEVER suggest a different bed than the engine ranked.",
          temperature: 0.2,
          maxOutputTokens: 400,
        },
      }),
    );

    const text = response.text?.trim();
    if (!text) {
      return {
        explanation: buildFallbackExplanation(input),
        source: "fallback",
      };
    }

    return { explanation: text, source: "gemini" };
  } catch (err) {
    console.warn(
      "[BedWise AI] Explain fallback triggered:",
      err instanceof Error ? err.message : "Unknown error",
    );
    return {
      explanation: buildFallbackExplanation(input),
      source: "fallback",
    };
  }
}

export interface ParseNoteResult {
  extracted: SanitizedParsedNote;
  source: "gemini" | "unavailable";
}

export async function parseAdmissionNoteWithGemini(
  note: string,
): Promise<ParseNoteResult> {
  if (!isGeminiConfigured()) {
    return {
      extracted: {
        departmentId: null,
        departmentEvidence: null,
        requiredCare: [],
        careEvidence: [],
        isolation: null,
        isolationEvidence: null,
        ageGroup: null,
        ageGroupEvidence: null,
      },
      source: "unavailable",
    };
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await withTimeout(
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Extract structured bed-allocation fields from this fictional admission note. Do not infer priority.\n\nNote:\n${note}`,
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            departmentId: {
              type: Type.STRING,
              nullable: true,
              enum: [...ALLOWED_DEPARTMENT_IDS],
            },
            departmentEvidence: { type: Type.STRING, nullable: true },
            requiredCare: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                enum: [...ALLOWED_CARE_REQUIREMENTS],
              },
            },
            careEvidence: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  care: {
                    type: Type.STRING,
                    enum: [...ALLOWED_CARE_REQUIREMENTS],
                  },
                  quote: { type: Type.STRING },
                },
                required: ["care", "quote"],
              },
            },
            isolation: {
              type: Type.STRING,
              nullable: true,
              enum: [...ALLOWED_ISOLATION_TYPES],
            },
            isolationEvidence: { type: Type.STRING, nullable: true },
            ageGroup: {
              type: Type.STRING,
              nullable: true,
              enum: [...ALLOWED_AGE_GROUPS],
            },
            ageGroupEvidence: { type: Type.STRING, nullable: true },
          },
          required: ["requiredCare", "careEvidence"],
        },
      },
    }),
  );

  if (!response.text) {
    throw new Error("Empty structured response from Gemini.");
  }

  const rawJson: unknown = JSON.parse(response.text);
  const extracted = sanitizeParsedNote(rawJson);

  return { extracted, source: "gemini" };
}
