import { json } from "./_utils.js";
export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return json({ error: "قاعدة البيانات DB غير مربوطة بعد." }, 500);
    const body = await request.json();
    const name = String(body.name || "").trim().slice(0, 70);
    const email = String(body.email || "").trim().slice(0, 120);
    const message = String(body.message || "").trim().slice(0, 3000);
    if (name.length < 2 || message.length < 5)
      return json({ error: "يرجى إدخال الاسم وتفاصيل الرسالة" }, 400);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return json({ error: "البريد الإلكتروني غير صحيح" }, 400);
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    await env.DB.prepare(
      "INSERT INTO complaints (id, name, email, message, created_at) VALUES (?, ?, ?, ?, ?)"
    ).bind(id, name, email, message, createdAt).run();
    return json({ ok: true, id });
  } catch {
    return json({ error: "حدث خطأ أثناء حفظ الرسالة." }, 500);
  }
}
