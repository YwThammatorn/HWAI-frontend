import { apiUrl } from "./client";
import type { AssignmentAttachment, CriterionLevel } from "@/lib/assignments";

// AI Rubric Assistant, backed by HWAI-backend's POST /api/rubric-ai/suggest: the AI (Gemini or Claude, the backend's AI_PROVIDER) drafts the criteria from the brief and
// reads the assignment's attached PDFs, images and text files. Nothing is saved — the editor shows the draft and the
// teacher applies it.
//
// Always tried, even without NEXT_PUBLIC_API_URL: then the path is this site's own /api/rubric-ai/suggest, which does not
// exist (404), and the editor falls back to its built-in templates. That same relative path is what the Playwright
// suite intercepts to test the AI path without a backend.

export interface RubricAiRequest {
  brief: string;
  lang: "th" | "en";
  /** Level names, best → worst; every criterion comes back with exactly these. */
  levelLabels: string[];
  totalPoints: number;
  attachments: AssignmentAttachment[];
}

export interface RubricAiCriterion {
  name: string;
  description: string;
  points: number;
  levels: CriterionLevel[];
}

export interface RubricAiResult {
  criteria: RubricAiCriterion[];
  /** What the AI wants the teacher to know about the draft (may be empty). */
  note: string;
  /** Which AI wrote it, and the model. */
  provider?: "gemini" | "anthropic";
  model: string;
  /** Attached files the AI read. */
  filesRead: string[];
  /** Attached files it could not read, and why. */
  filesSkipped: { name: string; reason: "not_found" | "unsupported_type" | "too_large" }[];
}

/** Why the AI draft was not available — decides what the editor tells the teacher. */
export type RubricAiFailure = "not_connected" | "not_configured" | "busy" | "unreadable" | "failed";

export class RubricAiError extends Error {
  constructor(public reason: RubricAiFailure, public status: number) {
    super(`AI rubric suggestion failed: ${reason} (${status})`);
    this.name = "RubricAiError";
  }
}

function failureOf(status: number): RubricAiFailure {
  if (status === 404) return "not_connected"; // no backend behind this path (mock mode)
  if (status === 503) return "not_configured";
  if (status === 429) return "busy";
  if (status === 422) return "unreadable";
  return "failed";
}

export async function suggestRubric(req: RubricAiRequest, signal?: AbortSignal): Promise<RubricAiResult> {
  let res: Response;
  try {
    res = await fetch(apiUrl("/api/rubric-ai/suggest"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      // only what the backend reads from each attachment
      body: JSON.stringify({ ...req, attachments: req.attachments.map(({ kind, name, source, ref }) => ({ kind, name, source, ref })) }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new RubricAiError("not_connected", 0);
  }
  if (!res.ok) throw new RubricAiError(failureOf(res.status), res.status);
  const data = (await res.json().catch(() => null)) as RubricAiResult | null;
  if (!data || !Array.isArray(data.criteria) || data.criteria.length === 0) throw new RubricAiError("failed", res.status);
  return data;
}
