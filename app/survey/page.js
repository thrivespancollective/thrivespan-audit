"use client";

// Build survey — one question per screen, saves as she goes, every answer optional.
import { useEffect, useState } from "react";
import { QUESTIONS, SURVEY_ID } from "@/lib/survey";

const DRAFT_KEY = `svy_${SURVEY_ID}`;

const btn =
  "inline-flex items-center justify-center rounded-full bg-plum text-cream px-6 py-3 text-base font-medium tracking-wide hover:bg-plum/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-cream disabled:opacity-50";
const btnQuiet =
  "text-base text-plum underline underline-offset-4 decoration-gold/70 hover:decoration-plum focus:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded";
const input =
  "w-full rounded-md border border-plum/20 bg-white px-3 py-3 text-lg text-charcoal placeholder:text-charcoal/35 focus:outline-none focus:border-plum focus:ring-1 focus:ring-plum";

export default function SurveyPage() {
  const [step, setStep] = useState(0); // 0 = name · 1..7 = questions · 8 = done
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState(QUESTIONS.map(() => ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (d) {
        setName(d.name || "");
        if (Array.isArray(d.answers)) setAnswers(QUESTIONS.map((_, i) => d.answers[i] || ""));
        if (d.step === 8) setStep(8);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, answers, step: step === 8 ? 8 : undefined }));
    } catch {}
  }, [name, answers, step]);

  const total = QUESTIONS.length;
  const q = step >= 1 && step <= total ? step - 1 : null;

  async function submit() {
    setBusy(true);
    setError("");
    const res = await fetch("/api/survey", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, answers }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: "That didn't go through. Try again in a minute." }));
    setBusy(false);
    if (data.ok) setStep(8);
    else setError(data.error);
  }

  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-10 sm:py-14">
        <header className="mb-10">
          <p className="text-[11px] uppercase tracking-[0.22em] text-plum/70">TeamQueen</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-plum leading-tight mt-1">Seven questions</h1>
          <p className="font-serif italic text-lg text-plum/80 mt-1">Before we plan January.</p>
          <div className="h-px bg-gold/60 mt-5" />
        </header>

        {error && (
          <p role="alert" className="mb-6 border-l-2 border-plum bg-blush/40 px-4 py-3 text-base">
            {error}
          </p>
        )}

        {step === 0 && (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) setStep(1);
            }}
          >
            <p className="text-lg leading-relaxed">A line each. Every question is optional, and your answers save as you go.</p>
            <div className="space-y-2">
              <label htmlFor="svy-name" className="text-base font-medium">Your first name</label>
              <input id="svy-name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required />
            </div>
            <button className={btn} disabled={!name.trim()}>Start</button>
          </form>
        )}

        {q !== null && (
          <section className="space-y-6">
            <p className="text-sm text-plum/70">{step} of {total}</p>
            <label htmlFor="svy-answer" className="block font-serif text-2xl sm:text-3xl text-plum leading-snug">
              {QUESTIONS[q]}
            </label>
            <textarea
              id="svy-answer"
              key={q}
              rows={5}
              className={input}
              value={answers[q]}
              onChange={(e) => setAnswers((a) => a.map((v, i) => (i === q ? e.target.value : v)))}
              autoFocus
            />
            <div className="flex items-center gap-6">
              {step < total ? (
                <button className={btn} onClick={() => setStep(step + 1)}>Next</button>
              ) : (
                <button className={btn} onClick={submit} disabled={busy || !answers.some((a) => a.trim())}>
                  {busy ? "Sending…" : "Send to Juls"}
                </button>
              )}
              <button className={btnQuiet} onClick={() => setStep(step - 1)}>Back</button>
            </div>
          </section>
        )}

        {step === 8 && (
          <section className="space-y-4">
            <p className="font-serif text-3xl text-plum">Thank you, {name.trim() || "Queen"}.</p>
            <p className="text-lg leading-relaxed">It's in. See you Monday. 👑 Juls</p>
          </section>
        )}
      </div>
    </div>
  );
}
