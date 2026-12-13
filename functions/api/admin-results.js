import { json, equal, signToken, verifyToken } from "./_utils.js";

const ADMIN_EMAIL = "ibrahimhamad5010@gmail.com";
export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB || !env.ADMIN_PASSWORD || !env.ADMIN_TOKEN_SECRET)
      return json({ error: "إعدادات الإدارة أو قاعدة البيانات غير مكتملة." }, 500);
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!equal(email, ADMIN_EMAIL) || !equal(password, env.ADMIN_PASSWORD))
      return json({ error: "البريد غير مخول أو كلمة المرور غير صحيحة." }, 401);
    const token = await signToken(env.ADMIN_TOKEN_SECRET, ADMIN_EMAIL, Date.now() + 8 * 60 * 60 * 1000);
    const [examsResult, complaintsResult] = await Promise.all([
      env.DB.prepare("SELECT id, candidate, email, answers, score, total, created_at AS createdAt FROM exams ORDER BY created_at DESC").all(),
      env.DB.prepare("SELECT id, name, email, message, created_at AS createdAt FROM complaints ORDER BY created_at DESC").all()
    ]);
    const exams = (examsResult.results || []).map(x => ({ ...x, answers: JSON.parse(x.answers || "[]") }));
    return json({ token, exams, complaints: complaintsResult.results || [] });
  } catch {
    return json({ error: "تعذر تحميل لوحة الإدارة." }, 500);
  }
}
export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB || !env.ADMIN_TOKEN_SECRET) return json({ error: "إعدادات الخادم غير مكتملة." }, 500);
    const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!(await verifyToken(env.ADMIN_TOKEN_SECRET, token, ADMIN_EMAIL)))
      return json({ error: "انتهت الجلسة أو غير مصرح." }, 401);
    const [examsResult, complaintsResult] = await Promise.all([
      env.DB.prepare("SELECT id, candidate, email, answers, score, total, created_at AS createdAt FROM exams ORDER BY created_at DESC").all(),
      env.DB.prepare("SELECT id, name, email, message, created_at AS createdAt FROM complaints ORDER BY created_at DESC").all()
    ]);
    const exams = (examsResult.results || []).map(x => ({ ...x, answers: JSON.parse(x.answers || "[]") }));
    return json({ exams, complaints: complaintsResult.results || [] });
  } catch {
    return json({ error: "تعذر تحديث لوحة الإدارة." }, 500);
  }
}
