import { test, expect, Page, Route } from "@playwright/test";

import { BASE } from "./base";

// AI Rubric Assistant backed by an AI — Gemini or Claude (HWAI-backend POST /api/rubric-ai/suggest, 10/12/2569). The suite runs without a backend,
// so the endpoint is intercepted here; with nothing intercepting it the path 404s and the built-in templates answer instead.

const NOW = "2026-01-01T00:00:00.000Z";
const COURSE = {
  id: "c-ai", name: "Programming", description: "", status: "active",
  coverColor: "#2DD4BF", courseTemplateId: "ct-ai", term: 1, academicYear: 2569,
  sectionNumber: "1", code: "01076001", schedule: "-", room: "-", createdAt: NOW, updatedAt: NOW,
};

const AI_ANSWER = {
  criteria: [
    { name: "Correct results", description: "mean() and median() return the right values", points: 50, levels: [
      { label: "ดีเยี่ยม", description: "Correct on every case in the spec, including the empty list" },
      { label: "ดี", description: "Correct on the normal cases, one edge case wrong" },
      { label: "พอใช้", description: "Only one of the two functions is correct" },
      { label: "ต้องปรับปรุง", description: "Neither function gives correct results" },
    ] },
    { name: "Unit tests", description: "Tests cover the cases in section 2 of the spec", points: 30, levels: [
      { label: "ดีเยี่ยม", description: "Every case in section 2 has a test" },
      { label: "ดี", description: "Most cases tested" },
      { label: "พอใช้", description: "A few tests" },
      { label: "ต้องปรับปรุง", description: "No tests" },
    ] },
    { name: "Code style", description: "PEP 8, clear names", points: 20, levels: [
      { label: "ดีเยี่ยม", description: "Clean PEP 8 throughout" },
      { label: "ดี", description: "Minor style issues" },
      { label: "พอใช้", description: "Hard to read in places" },
      { label: "ต้องปรับปรุง", description: "Hard to follow" },
    ] },
  ],
  note: "Weights follow the marking scheme on page 2 of the spec.",
  model: "claude-opus-5-5",
  filesRead: ["lab3-spec.pdf"],
  filesSkipped: [{ name: "old-rubric.docx", reason: "unsupported_type" }],
};

async function seedTeacher(page: Page) {
  await page.addInitScript((data) => {
    localStorage.setItem("hwai_lang", "en");
    localStorage.setItem("hwai_user", JSON.stringify({ name: "Somsak", email: "somsak@kmitl.ac.th", role: "teacher" }));
    localStorage.setItem("hwai_courses_v2", JSON.stringify([data.course]));
    localStorage.setItem("hwai_assignments_v1", JSON.stringify([]));
    localStorage.setItem("hwai_rubrics_v1", JSON.stringify([]));
  }, { course: COURSE });
}

async function openAssistant(page: Page, brief: string) {
  await page.getByRole("button", { name: /AI Rubric Assistant/i }).click();
  const dialog = page.getByRole("dialog", { name: "AI Rubric Assistant" });
  await dialog.getByLabel("What should this assignment assess?").fill(brief);
  await dialog.getByRole("button", { name: "Generate criteria" }).click();
  return dialog;
}

const SUGGEST = "**/api/rubric-ai/suggest";

test.describe("AI Rubric Assistant — the AI through the backend", () => {
  test.beforeEach(async ({ page }) => {
    await seedTeacher(page);
    await page.goto(`${BASE}/teacher/courses/c-ai/assignments/new`);
    await page.waitForLoadState("networkidle");
  });

  test("sends the brief and the attachments, shows Claude's draft with what it read, and applies it as is", async ({ page }) => {
    let sent: Record<string, unknown> | null = null;
    await page.route(SUGGEST, async (route: Route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: AI_ANSWER });
    });

    await page.locator('input[type="file"]').setInputFiles({ name: "lab3-spec.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 spec") });
    await page.getByRole("button", { name: "Add link" }).click();
    await page.getByLabel("Link URL").fill("github.com/kmitl/lab3");
    await page.getByLabel("Display name").fill("Starter repo");
    await page.getByRole("button", { name: "Add", exact: true }).click();

    const dialog = await openAssistant(page, "Lab 3: write mean() and median() in Python with unit tests");
    await expect(dialog.getByRole("button", { name: "Apply Suggestions" })).toBeVisible();

    // what went to the backend
    expect(sent).not.toBeNull();
    const body = sent as unknown as { brief: string; lang: string; levelLabels: string[]; totalPoints: number; attachments: { kind: string; name: string; source: string; ref: string }[] };
    expect(body.brief).toBe("Lab 3: write mean() and median() in Python with unit tests");
    expect(body.lang).toBe("en");
    expect(body.levelLabels).toEqual(["ดีเยี่ยม", "ดี", "พอใช้", "ต้องปรับปรุง"]);
    expect(body.totalPoints).toBe(100);
    expect(body.attachments).toHaveLength(2);
    expect(body.attachments[0]).toMatchObject({ kind: "file", name: "lab3-spec.pdf", source: "upload" });
    expect(body.attachments[0].ref).toBeTruthy();
    expect(body.attachments[1]).toEqual({ kind: "link", name: "Starter repo", source: "url", ref: "https://github.com/kmitl/lab3" });
    expect(Object.keys(body.attachments[0]).sort()).toEqual(["kind", "name", "ref", "source"]); // nothing else leaves the page

    // where the draft came from
    const note = dialog.getByTestId("ai-source");
    await expect(note).toHaveAttribute("data-source", "ai");
    await expect(note).toContainText("Drafted by AI from the brief and the attached files: lab3-spec.pdf");
    await expect(note).toContainText("Weights follow the marking scheme on page 2 of the spec.");
    await expect(dialog.getByTestId("ai-files-skipped")).toContainText("old-rubric.docx (the AI can't read this file type)");
    await expect(dialog).toContainText("Correct on every case in the spec, including the empty list");

    await dialog.getByRole("button", { name: "Apply Suggestions" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByLabel("Criterion name")).toHaveCount(3);
    await expect(page.getByLabel("Criterion name").nth(0)).toHaveValue("Correct results");
    await expect(page.getByLabel("Criterion name").nth(2)).toHaveValue("Code style");
    await expect(page.getByText("100 pts total")).toBeVisible();
    await expect(page.getByText("Every case in section 2 has a test")).toBeVisible();   // the level wording came along
  });

  test("a Thai brief asks for Thai, even with the English interface", async ({ page }) => {
    let lang = "";
    await page.route(SUGGEST, async (route) => {
      lang = route.request().postDataJSON().lang;
      await route.fulfill({ json: AI_ANSWER });
    });
    const dialog = await openAssistant(page, "แล็บ 3 เขียนฟังก์ชันหาค่าเฉลี่ยด้วย Python");
    await expect(dialog.getByTestId("ai-source")).toHaveAttribute("data-source", "ai");
    expect(lang).toBe("th");
  });

  test("AI not set up on the server (503) → template suggestions, saying so, and Try again reaches the AI", async ({ page }) => {
    let calls = 0;
    await page.route(SUGGEST, async (route) => {
      calls++;
      if (calls === 1) await route.fulfill({ status: 503, json: { error: "The AI service is not available" } });
      else await route.fulfill({ json: AI_ANSWER });
    });
    const dialog = await openAssistant(page, "A research summary");
    const note = dialog.getByTestId("ai-source");
    await expect(note).toHaveAttribute("data-source", "template");
    await expect(note).toContainText("The AI isn't set up on the server, so these are template suggestions");
    await expect(dialog.getByText("Content Completeness", { exact: true })).toBeVisible();   // the general-purpose template

    await note.getByRole("button", { name: "Try again" }).click();
    await expect(dialog.getByTestId("ai-source")).toHaveAttribute("data-source", "ai");
    await expect(dialog.getByText("Correct results", { exact: true })).toBeVisible();
    expect(calls).toBe(2);
  });

  test("AI busy (429) says so", async ({ page }) => {
    await page.route(SUGGEST, (route) => route.fulfill({ status: 429, json: { error: "busy" } }));
    const dialog = await openAssistant(page, "A research summary");
    await expect(dialog.getByTestId("ai-source")).toContainText("The AI is busy right now");
  });

  test("no backend at all (the path 404s) → templates, no Try again", async ({ page }) => {
    const dialog = await openAssistant(page, "A research summary");   // nothing intercepts: this site has no such route
    const note = dialog.getByTestId("ai-source");
    await expect(note).toHaveAttribute("data-source", "template", { timeout: 15_000 });
    await expect(note).toContainText("The AI isn't connected, so these are template suggestions");
    await expect(note.getByRole("button", { name: "Try again" })).toHaveCount(0);
  });

  test("closing the dialog while the AI is working drops its late answer", async ({ page }) => {
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route(SUGGEST, async (route) => {
      await gate;
      await route.fulfill({ json: AI_ANSWER }).catch(() => {});   // the page already aborted it
    });
    const dialog = await openAssistant(page, "A research summary");
    await expect(dialog.getByRole("status")).toContainText("Analyzing assignment...");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    release();
    await page.waitForTimeout(500);
    await expect(page.getByLabel("Criterion name")).toHaveCount(1);   // the rubric still has its one starting criterion
    await page.getByRole("button", { name: /AI Rubric Assistant/i }).click();
    await expect(page.getByRole("dialog", { name: "AI Rubric Assistant" }).getByLabel("What should this assignment assess?")).toBeVisible();
  });
});

// A criterion's own "Generate" button (28/12/2569): it used to fill in placeholder sentences in the SCREEN's language, so an English
// screen wrapped a Thai criterion in English ("Clearly demonstrates ความถูกต้อง... with strong evidence"). Now the AI writes the levels
// (POST /api/rubric-ai/levels) in the rubric's language — the brief's — and the template fallback follows that language too.
test.describe("A criterion's Generate button — the rubric's language, not the screen's", () => {
  const LEVELS = "**/api/rubric-ai/levels";
  const THAI_LEVELS = {
    description: "ฟังก์ชัน mean และ median คืนค่าถูกต้องตามสเปก",
    levels: [
      { label: "ดีเยี่ยม", description: "คืนค่าถูกต้องครบทั้ง 6 กรณี รวมถึงลิสต์ว่างที่ต้อง raise ValueError" },
      { label: "ดี", description: "ถูกต้อง 4–5 กรณี" },
      { label: "ต้องปรับปรุง", description: "ถูกต้องไม่เกิน 3 กรณี" },
    ],
    provider: "gemini", model: "gemini-3.5-flash", filesRead: [], filesSkipped: [],
  };
  /** English letters outside the words a Thai rubric may keep (names and terms such as Python, pytest, ValueError). */
  const englishWords = (s: string) => (s.match(/[A-Za-z]{3,}/g) ?? []).filter((w) => !["Python", "pytest", "ValueError", "mean", "median"].includes(w));

  test.beforeEach(async ({ page }) => {
    await seedTeacher(page);   // English interface
    await page.goto(`${BASE}/teacher/courses/c-ai/assignments/new`);
    await page.waitForLoadState("networkidle");
    await page.getByPlaceholder("เช่น รายงานการวิจัยผู้ใช้").fill("Lab 3: ฟังก์ชันสถิติพื้นฐาน");
    await page.getByPlaceholder(/^อธิบายวัตถุประสงค์/).fill("เขียนฟังก์ชัน mean และ median ด้วย Python พร้อมชุดทดสอบ pytest");
    await page.getByLabel("Criterion name").first().fill("ความถูกต้องของฟังก์ชัน");
  });

  test("asks the AI in Thai for a Thai brief on the English screen, and fills in its levels and the empty description", async ({ page }) => {
    let sent: Record<string, any> | null = null;
    await page.route(LEVELS, async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: THAI_LEVELS });
    });
    await page.getByRole("button", { name: "Add New Criterion" }).click();
    await page.getByLabel("Criterion name").nth(1).fill("ชุดทดสอบ pytest");
    const card = page.locator("[data-testid^='criterion-card-']").first();
    await card.getByRole("button", { name: "Generate" }).click();

    await expect(card.getByLabel("ความถูกต้องของฟังก์ชัน — Excellent")).toHaveValue(THAI_LEVELS.levels[0].description);
    await expect(card.getByLabel("ความถูกต้องของฟังก์ชัน — Needs Improvement")).toHaveValue("ถูกต้องไม่เกิน 3 กรณี");
    await expect(card.getByPlaceholder("อธิบายสิ่งที่นักศึกษาต้องแสดงในเกณฑ์นี้...")).toHaveValue(THAI_LEVELS.description);
    await expect(card.locator("[data-testid^='generate-fallback-']")).toHaveCount(0);
    expect(sent!.lang).toBe("th");
    expect(sent!.criterion.name).toBe("ความถูกต้องของฟังก์ชัน");
    expect(sent!.brief).toContain("Lab 3: ฟังก์ชันสถิติพื้นฐาน");
    expect(sent!.brief).toContain("ชุดทดสอบ pytest");
    expect(sent!.levelLabels).toEqual(["ดีเยี่ยม", "ดี", "ต้องปรับปรุง"]);   // a Thai rubric's level names, as stored
    expect(sent!.otherCriteria).toEqual(["ชุดทดสอบ pytest"]);
  });

  test("the teacher's own description is kept", async ({ page }) => {
    await page.route(LEVELS, (route) => route.fulfill({ json: THAI_LEVELS }));
    const card = page.locator("[data-testid^='criterion-card-']").first();
    await card.getByPlaceholder("อธิบายสิ่งที่นักศึกษาต้องแสดงในเกณฑ์นี้...").fill("ผลลัพธ์ของฟังก์ชันถูกต้อง");
    await card.getByRole("button", { name: "Generate" }).click();
    await expect(card.getByLabel("ความถูกต้องของฟังก์ชัน — Good")).toHaveValue("ถูกต้อง 4–5 กรณี");
    await expect(card.getByPlaceholder("อธิบายสิ่งที่นักศึกษาต้องแสดงในเกณฑ์นี้...")).toHaveValue("ผลลัพธ์ของฟังก์ชันถูกต้อง");
  });

  test("AI busy → Thai template wording (no English sentences), saying so; Generate again reaches the AI", async ({ page }) => {
    let calls = 0;
    await page.route(LEVELS, async (route) => {
      calls++;
      if (calls === 1) await route.fulfill({ status: 429, json: { error: "busy" } });
      else await route.fulfill({ json: THAI_LEVELS });
    });
    const card = page.locator("[data-testid^='criterion-card-']").first();
    await card.getByRole("button", { name: "Generate" }).click();
    await expect(card.locator("[data-testid^='generate-fallback-']")).toContainText("The AI is busy right now, so the levels use template wording");
    const wording = await card.locator("textarea[aria-label^='ความถูกต้องของฟังก์ชัน — ']").evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value));
    expect(wording).toHaveLength(3);
    for (const w of wording) {
      expect(w).toMatch(/[฀-๿]/);
      expect(englishWords(w), `English in "${w}"`).toEqual([]);
    }

    await card.getByRole("button", { name: "Generate" }).click();
    await expect(card.getByLabel("ความถูกต้องของฟังก์ชัน — Excellent")).toHaveValue(THAI_LEVELS.levels[0].description);
    await expect(card.locator("[data-testid^='generate-fallback-']")).toHaveCount(0);
    expect(calls).toBe(2);
  });

  test("adding levels to a Thai rubric on the English screen writes Thai, and names the new level in Thai", async ({ page }) => {
    const header = page.getByTestId("level-control");
    await header.getByRole("button", { name: "Add a level to every criterion" }).click();
    await header.getByRole("button", { name: "Add a level to every criterion" }).click();   // 5 levels
    const card = page.locator("[data-testid^='criterion-card-']").first();
    const labels = await card.getByLabel("Level name").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    expect(labels).toContain("ระดับที่ 4");
    const added = await card.locator("textarea[aria-label^='ความถูกต้องของฟังก์ชัน — ']").evaluateAll((els) => els.map((e) => (e as HTMLTextAreaElement).value).filter(Boolean));
    expect(added.length).toBeGreaterThan(0);
    for (const w of added) expect(englishWords(w), `English in "${w}"`).toEqual([]);
  });

  test("the assistant's template fallback names a Thai brief's criteria in Thai only", async ({ page }) => {
    await page.route(SUGGEST, (route) => route.fulfill({ status: 503, json: { error: "not set up" } }));
    const dialog = await openAssistant(page, "ออกแบบหน้าจอแอปและทำ prototype ใน Figma พร้อม Usability Testing");
    await expect(dialog.getByTestId("ai-source")).toHaveAttribute("data-source", "template");
    await dialog.getByRole("button", { name: "Apply Suggestions" }).click();
    const names = await page.getByLabel("Criterion name").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
    expect(names.length).toBeGreaterThan(2);
    for (const n of names) {
      expect(n).toMatch(/^C\d+ · [฀-๿]/);
      expect(n, n).not.toContain(" / ");
    }
  });
});
