"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";

export type Contact = {
  name: string;
  publicName: string;
  steamName: string;
  whatsappName: string;
  phoneNumber: string;
  discord: string;
};

const FIELDS: { key: Exclude<keyof Contact, "name">; label: string; hint?: string; type?: string; autoComplete?: string }[] = [
  { key: "publicName", label: "Nombre que ven los demás", autoComplete: "nickname" },
  { key: "steamName", label: "Nombre en Steam", hint: "Con este nombre te reconoce el servidor para la asistencia." },
  { key: "discord", label: "Discord" },
  { key: "whatsappName", label: "Nombre en WhatsApp" },
  { key: "phoneNumber", label: "Teléfono", type: "tel", autoComplete: "tel" },
];

export function ContactForm({ contact, api, readOnly }: { contact: Contact; api: { backendBaseUrl: string; accessToken: string }; readOnly: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(contact);
  const [form, setForm] = useState(contact);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const changed = FIELDS.some(({ key }) => form[key] !== saved[key]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const { publicName, steamName, whatsappName, phoneNumber, discord } = form;
      await apiRequest(`${api.backendBaseUrl}/auth/profile`, api.accessToken, {
        method: "PATCH",
        body: { publicName, steamName, whatsappName, phoneNumber, discord },
      });
      setSaved(form);
      setMessage({ ok: true, text: "Datos guardados." });
      router.refresh();
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="datos-titulo" className="rounded-2xl border border-foreground/10 bg-background/70 p-5 backdrop-blur sm:p-6">
      <h2 id="datos-titulo" className="text-lg font-semibold text-foreground">
        Datos de contacto
      </h2>
      <p className="mt-1 text-sm text-foreground/75">
        El nombre lo ven todos. El resto, solo {readOnly ? "la persona" : "vos"} y los administradores.
      </p>
      <form onSubmit={onSubmit} className="mt-5 grid gap-5 sm:grid-cols-2">
        {FIELDS.map(({ key, label, hint, type, autoComplete }) => (
          <div key={key}>
            <label htmlFor={`dato-${key}`} className="block text-sm font-medium text-foreground/85">
              {label}
            </label>
            <input
              id={`dato-${key}`}
              type={type ?? "text"}
              value={form[key]}
              onChange={(e) => {
                setMessage(null);
                setForm({ ...form, [key]: e.target.value });
              }}
              placeholder={key === "publicName" ? contact.name : undefined}
              autoComplete={autoComplete ?? "off"}
              readOnly={readOnly}
              aria-describedby={hint ? `dato-${key}-nota` : undefined}
              className="mt-1.5 h-11 w-full rounded-xl border border-foreground/15 bg-background px-3 text-base text-foreground placeholder:text-foreground/50 read-only:border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40 sm:text-sm"
            />
            {hint ? (
              <p id={`dato-${key}-nota`} className="mt-1.5 text-sm text-foreground/70">
                {hint}
              </p>
            ) : null}
          </div>
        ))}
        {readOnly ? null : (
          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <button
              type="submit"
              disabled={busy || !changed}
              className="inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-semibold text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50"
            >
              {busy ? "Guardando…" : "Guardar datos"}
            </button>
            <p role="status" className={`text-sm font-semibold ${message?.ok ? "text-foreground/80" : "text-reserve"}`}>
              {message?.text}
            </p>
          </div>
        )}
      </form>
    </section>
  );
}
