import { json } from "./_utils.js";

const CORRECT = [1, 2, 1, 2, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2];
export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return json({ error: "قاعدة البيانات DB غير مربوطة بعد." }, 500);
    const body = await request.json();
    const candidate = String(body.candidate || "").trim().slice(0, 70);
    const email = String(body.email || "").trim().slice(0, 120);
    const answers = body.answers;
    if (candidate.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({ error: "بيانات الاسم أو البريد غير صحيحة" }, 400);
    if (!Array.isArray(answers) || answers.length !== 15 ||
        answers.some(x => !Number.isInteger(x) || x < 0 || x > 3))
      return json({ error: "إجابات الاختبار غير مكتملة" }, 400);
    const score = answers.reduce((n, a, i) => n + (a === CORRECT[i] ? 1 : 0), 0);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO exams (id, candidate, email, answers, score, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(id, candidate, email, JSON.stringify(answers), score, 15, createdAt).run();
    return json({ ok: true, id });
  } catch {
    return json({ error: "حدث خطأ أثناء حفظ الاختبار." }, 500);
  }
}
