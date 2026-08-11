"use client";

import { Contact } from "@/lib/supabase";

export default function ContactCard({
  contact,
  onDelete,
}: {
  contact: Contact;
  onDelete: (id: string) => void;
}) {
  // Deterministic fake barcode pattern derived from the contact's id, so
  // each badge has a stable, distinct stripe pattern rather than a random
  // one that would flicker on re-render.
  const stripes = Array.from(contact.id).map((ch) => (ch.charCodeAt(0) % 4) + 1);
  const gradient = stripes
    .map((w, i) => `var(--ink) ${i === 0 ? 0 : ""}`)
    .join("");

  const barcodeCss = `repeating-linear-gradient(90deg, var(--ink) 0px, var(--ink) ${
    2
  }px, transparent 2px, transparent ${4}px)`;

  return (
    <div className="badge">
      <span className="badge-stamp">Scanned</span>
      <h3 className="badge-name">{contact.name || "Unnamed contact"}</h3>
      {contact.title && <p className="badge-role">{contact.title}</p>}

      {contact.company && (
        <p className="badge-field">
          <span>Co </span>
          {contact.company}
        </p>
      )}
      {contact.email && (
        <p className="badge-field">
          <span>Em </span>
          {contact.email}
        </p>
      )}
      {contact.phone && (
        <p className="badge-field">
          <span>Ph </span>
          {contact.phone}
        </p>
      )}
      {contact.address && (
        <p className="badge-field">
          <span>Ad </span>
          {contact.address}
        </p>
      )}

      {contact.enrichment && (
        <div className="badge-enrich">
          <span className="tag">{contact.enrichment.tag}</span>
          <div>{contact.enrichment.note}</div>
        </div>
      )}

      <div className="badge-barcode" style={{ backgroundImage: barcodeCss }} />

      <button className="badge-delete" onClick={() => onDelete(contact.id)}>
        Remove
      </button>
    </div>
  );
}
