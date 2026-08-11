"use client";

import { useRef, useState } from "react";
import { parseCardText, ParsedCard } from "@/lib/parseCard";
import { Contact } from "@/lib/supabase";

type Stage = "idle" | "scanning" | "review" | "saving";

const EMPTY_FORM: ParsedCard = {
  name: "",
  title: "",
  company: "",
  email: "",
  phone: "",
  address: "",
};

export default function CardScanner({
  onSaved,
}: {
  onSaved: (contact: Contact) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [form, setForm] = useState<ParsedCard>(EMPTY_FORM);
  const [rawText, setRawText] = useState("");
  const [error, setError] = useState("");

  async function handleFile(file: File) {
    setError("");
    setImagePreview(URL.createObjectURL(file));
    setStage("scanning");
    setProgress(0);
    setProgressLabel("Loading OCR engine…");

    try {
      // Dynamic import: tesseract.js touches the DOM/worker APIs, so it
      // must not be pulled in during server-side rendering.
      const Tesseract = (await import("tesseract.js")).default;

      const { data } = await Tesseract.recognize(file, "eng", {
        logger: (m: any) => {
          if (m.status && typeof m.progress === "number") {
            setProgressLabel(m.status);
            setProgress(Math.round(m.progress * 100));
          }
        },
      });

      const text = data.text || "";
      setRawText(text);
      const parsed = parseCardText(text);
      setForm(parsed);
      setStage("review");
    } catch (err: any) {
      setError("Couldn't read that image. Try a clearer photo or a different file.");
      setStage("idle");
    }
  }

  function handleFieldChange(field: keyof ParsedCard, value: string) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function reset() {
    setStage("idle");
    setForm(EMPTY_FORM);
    setImagePreview(null);
    setRawText("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSave() {
    setStage("saving");
    setError("");
    try {
      // Fetch a placeholder enrichment slot alongside the save — see
      // app/api/enrich/route.ts for why this is a labeled demo value
      // rather than fabricated facts about a real person.
      const enrichRes = await fetch("/api/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, company: form.company }),
      });
      const enrichment = enrichRes.ok ? await enrichRes.json() : null;

      const res = await fetch("/api/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          raw_text: rawText,
          enrichment: enrichment ? { tag: enrichment.tag, note: enrichment.note } : null,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Save failed.");
      }

      const { contact } = await res.json();
      onSaved(contact);
      reset();
    } catch (err: any) {
      setError(err.message || "Couldn't save this contact.");
      setStage("review");
    }
  }

  return (
    <div className="scanner-panel">
      {stage === "idle" && (
        <div
          className="drop-zone"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="drop-zone-icon">▣</div>
          <div className="drop-zone-text">
            <strong>Tap to scan a card</strong>
            <br />
            camera capture or upload from your library
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{ display: "none" }}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      )}

      {stage === "scanning" && (
        <div>
          {imagePreview && <img className="preview-img" src={imagePreview} alt="Card being scanned" />}
          <div className="progress-row">
            <span className="mono">{progressLabel || "Reading…"}</span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
            <span>{progress}%</span>
          </div>
        </div>
      )}

      {(stage === "review" || stage === "saving") && (
        <div>
          {imagePreview && <img className="preview-img" src={imagePreview} alt="Scanned card" />}
          <div className="review-grid">
            <div className="review-field">
              <label>Name</label>
              <input value={form.name} onChange={(e) => handleFieldChange("name", e.target.value)} />
            </div>
            <div className="review-field">
              <label>Title</label>
              <input value={form.title} onChange={(e) => handleFieldChange("title", e.target.value)} />
            </div>
            <div className="review-field">
              <label>Company</label>
              <input value={form.company} onChange={(e) => handleFieldChange("company", e.target.value)} />
            </div>
            <div className="review-field">
              <label>Email</label>
              <input value={form.email} onChange={(e) => handleFieldChange("email", e.target.value)} />
            </div>
            <div className="review-field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => handleFieldChange("phone", e.target.value)} />
            </div>
            <div className="review-field">
              <label>Address</label>
              <input value={form.address} onChange={(e) => handleFieldChange("address", e.target.value)} />
            </div>
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="action-row">
            <button className="btn-primary" onClick={handleSave} disabled={stage === "saving" || !form.name}>
              {stage === "saving" ? "Saving…" : "Save contact"}
            </button>
            <button className="btn-secondary" onClick={reset} disabled={stage === "saving"}>
              Discard
            </button>
          </div>
        </div>
      )}

      {stage === "idle" && error && <p className="error-text">{error}</p>}
    </div>
  );
}
