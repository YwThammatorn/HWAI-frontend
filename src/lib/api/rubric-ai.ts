import { apiUrl } from "./client";
import type { AssignmentAttachment, CriterionLevel } from "@/lib/assignments";

// AI Rubric Assistant, backed by HWAI-backend's POST /api/rubric-ai/suggest: the AI (Gemini or Claude, the backend's AI_PROVIDER) drafts the criteria from the brief and
// reads the assignment's attached PDFs, images and text files. POST /api/rubric-ai/levels writes the levels of one criterion
// (its "Generate" button). Nothing is saved — the editor shows the draft and the teacher applies it.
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

async function postAi<T>(path: string, body: { attachments: AssignmentAttachment[] }, signal?: AbortSignal): Promise<{ data: T | null; status: number }> {
  let res: Response;
  try {
    res = await fetch(apiUrl(path), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      // only what the backend reads from each attachment
      body: JSON.stringify({ ...body, attachments: body.attachments.map(({ kind, name, source, ref }) => ({ kind, name, source, ref })) }),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new RubricAiError("not_connected", 0);
  }
  if (!res.ok) throw new RubricAiError(failureOf(res.status), res.status);
  return { data: (await res.json().catch(() => null)) as T | null, status: res.status };
}

export async function suggestRubric(req: RubricAiRequest, signal?: AbortSignal): Promise<RubricAiResult> {
  const { data, status } = await postAi<RubricAiResult>("/api/rubric-ai/suggest", req, signal);
  if (!data || !Array.isArray(data.criteria) || data.criteria.length === 0) throw new RubricAiError("failed", status);
  return data;
}

/** One criterion the teacher named: the AI writes its description and the wording of every level, in `lang`. */
export interface RubricAiLevelsRequest {
  /** The assignment's name and description (may be empty). */
  brief: string;
  /** The rubric's language (rubricLanguage), not the screen's. */
  lang: "th" | "en";
  criterion: { name: string; description: string; points?: number };
  /** The criterion's level names, best → worst; the answer has exactly these, in this order. */
  levelLabels: string[];
  /** The rubric's other criteria, so this one's levels stay on topic. */
  otherCriteria: string[];
  /** What a calibration found unclear about this criterion. */
  feedback?: string;
  attachments: AssignmentAttachment[];
}

export interface RubricAiLevelsResult {
  description: string;
  levels: CriterionLevel[];
  provider?: "gemini" | "anthropic";
  model: string;
  filesRead: string[];
  filesSkipped: RubricAiResult["filesSkipped"];
}

export async function suggestLevels(req: RubricAiLevelsRequest, signal?: AbortSignal): Promise<RubricAiLevelsResult> {
  const { data, status } = await postAi<RubricAiLevelsResult>("/api/rubric-ai/levels", req, signal);
  if (!data || !Array.isArray(data.levels) || data.levels.length !== req.levelLabels.length) throw new RubricAiError("failed", status);
  return data;
}
