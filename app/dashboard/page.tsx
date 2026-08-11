"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CardScanner from "@/components/CardScanner";
import ContactCard from "@/components/ContactCard";
import { Contact } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  async function loadContacts() {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/contacts");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load contacts.");
      setContacts(data.contacts || []);
    } catch (err: any) {
      setLoadError(err.message || "Failed to load contacts.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadContacts();
  }, []);

  function handleSaved(contact: Contact) {
    setContacts((prev) => [contact, ...prev]);
  }

  async function handleDelete(id: string) {
    const prev = contacts;
    setContacts((c) => c.filter((x) => x.id !== id));
    const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
    if (!res.ok) {
      setContacts(prev); // roll back on failure
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="wrap">
      <div className="topbar">
        <div className="brand">
          <span className="brand-mark" />
          <span>Collected</span>
        </div>
        <button className="logout-btn" onClick={handleLogout}>
          Log out
        </button>
      </div>

      <h2 className="section-title">Scan a new card</h2>
      <CardScanner onSaved={handleSaved} />

      <h2 className="section-title">Your contacts ({contacts.length})</h2>
      {loadError && <p className="error-text">{loadError}</p>}
      {loading ? (
        <p className="empty-state">Loading…</p>
      ) : contacts.length === 0 ? (
        <div className="empty-state">
          No cards yet — scan your first one above.
        </div>
      ) : (
        <div className="badge-grid">
          {contacts.map((c) => (
            <ContactCard key={c.id} contact={c} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
