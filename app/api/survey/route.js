// Build survey — saves each submission (append only) and emails Juls a copy.
import { QUESTIONS, SURVEY_ID } from "../../../lib/survey.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const NOTIFY = process.env.SURVEY_NOTIFY_TO || "team@thrivespancollective.com";
const FROM = process.env.RESEND_FROM || "Juls <team@teamqueen.co>";

async function save(row) {
  if (!URL_ || !TOKEN) return false;
  const res = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(["RPUSH", `svy:${SURVEY_ID}`, JSON.stringify(row)]),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return res.ok && !data.error;
}

async function notify(row) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const text = [
    `${row.name} answered the Build survey.`,
    "",
    ...QUESTIONS.flatMap((q, i) => [`${i + 1}. ${q}`, row.answers[i] || "(blank)", ""]),
  ].join("\n");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [NOTIFY], subject: `Survey: ${row.name}`, text }),
  });
  return res.ok;
}

export async function POST(request) {
  const body = (await request.json().catch(() => ({}))) || {};
  const name = String(body.name || "").trim().slice(0, 80);
  const answers = QUESTIONS.map((_, i) => String((body.answers || [])[i] || "").trim().slice(0, 4000));
  if (!name) return Response.json({ ok: false, error: "Add your first name so Juls knows it's you." }, { status: 400 });
  if (!answers.some(Boolean)) return Response.json({ ok: false, error: "Answer at least one question." }, { status: 400 });

  const row = { at: new Date().toISOString(), name, answers };
  const [saved, emailed] = await Promise.all([save(row).catch(() => false), notify(row).catch(() => false)]);
  if (!saved && !emailed) {
    console.warn("[survey] neither saved nor emailed", row);
    return Response.json({ ok: false, error: "That didn't go through. Try again in a minute." }, { status: 502 });
  }
  return Response.json({ ok: true });
}
