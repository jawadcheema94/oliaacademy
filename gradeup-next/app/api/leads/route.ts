import { NextResponse } from "next/server";

// Receives the trial and contact forms.
// ponytail: logs the lead and, if LEADS_WEBHOOK_URL is set, forwards it (Zapier/Make/Slack/Google Sheets webhook).
// Swap for a database or email provider when the client says where leads should go.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ ok: false, error: "bad_request" }, { status: 400 });

  // spam guards: hidden honeypot field filled in, or submitted faster than a human can type
  if (body.website || (body.startedAt && Date.now() - Number(body.startedAt) < 2000)) return NextResponse.json({ ok: true });

  const name = String(body.name ?? "").trim().slice(0, 120);
  const phone = String(body.phone ?? "").trim();
  if (name.length < 2 || !/^\+\d{8,15}$/.test(phone)) return NextResponse.json({ ok: false, error: "invalid" }, { status: 422 });

  const lead = {
    receivedAt: new Date().toISOString(),
    type: String(body.type ?? ""), name, phone,
    email: String(body.email ?? "").slice(0, 200),
    curriculum: String(body.curriculum ?? "").slice(0, 60),
    subject: String(body.subject ?? "").slice(0, 120),
    level: String(body.level ?? "").slice(0, 60),
    time: String(body.time ?? "").slice(0, 60),
    message: String(body.message ?? "").slice(0, 2000),
    source: String(body.source ?? "").slice(0, 80),
    sourcePage: String(body.sourcePage ?? "").slice(0, 200),
  };
  console.log("lead", lead);

  const hook = process.env.LEADS_WEBHOOK_URL;
  if (hook) {
    const r = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) }).catch(() => null);
    if (!r?.ok) return NextResponse.json({ ok: false, error: "upstream" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
