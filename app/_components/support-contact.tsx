"use client";

import { useState, type FormEvent } from "react";

type Status = "idle" | "sending" | "sent" | "error";

const supportEmail = "dxprojectsweb@gmail.com";

export default function SupportContact() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setError("");

    const form = event.currentTarget;
    const data = new FormData(form);
    if (String(data.get("website") ?? "").trim()) {
      setStatus("sent");
      form.reset();
      return;
    }

    try {
      const response = await fetch("/api/support/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? "").trim(),
          email: String(data.get("email") ?? "").trim(),
          topic: String(data.get("topic") ?? ""),
          message: String(data.get("message") ?? "").trim(),
          website: String(data.get("website") ?? "").trim(),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          typeof payload?.error === "string"
            ? payload.error
            : "No pudimos enviar tu mensaje. Intentá nuevamente o escribinos por correo.",
        );
      }
      setStatus("sent");
      form.reset();
    } catch (submissionError) {
      setStatus("error");
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "No pudimos conectar con el servicio de soporte. Escribinos a dxprojectsweb@gmail.com.",
      );
    }
  }

  return (
    <div className="grid gap-8 rounded-[8px] border border-[var(--altora-border)] bg-[var(--altora-bordeaux-deep)] p-6 sm:p-8 md:grid-cols-[.85fr_1.15fr]">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[1.8px] text-[var(--altora-champagne)]">Estamos para ayudarte</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-.04em] text-[var(--altora-ivory)]">Soporte ALTORA</h2>
        <p className="mt-3 text-sm leading-6 text-[var(--altora-muted)]">¿Tenés una consulta, encontraste un problema o necesitás asistencia? Nuestro equipo puede ayudarte.</p>
        <a href={`mailto:${supportEmail}?subject=${encodeURIComponent("Consulta de soporte ALTORA")}`} className="mt-5 inline-flex break-all text-sm font-semibold text-[var(--altora-champagne)] underline underline-offset-4">{supportEmail}</a>
        <p className="mt-2 text-xs text-[var(--altora-muted)]">Canal de soporte por correo electrónico. WhatsApp no está disponible en esta etapa.</p>
      </div>

      {status === "sent" ? (
        <div role="status" className="flex flex-col justify-center rounded-[8px] border border-[var(--altora-border)] bg-[var(--altora-black)] p-6 text-sm leading-6 text-[var(--altora-ivory)]">
          <strong className="text-[var(--altora-champagne)]">¡Gracias por escribirnos!</strong>
          <span>Tu mensaje fue recibido por el formulario de soporte.</span>
          <button type="button" onClick={() => setStatus("idle")} className="mt-4 w-fit text-xs font-bold text-[var(--altora-champagne)] underline underline-offset-4">Enviar otra consulta</button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
          <label className="form-label">Nombre<input required name="name" minLength={2} maxLength={100} autoComplete="name" className="form-input" placeholder="Tu nombre" /></label>
          <label className="form-label">Correo electrónico<input required name="email" type="email" maxLength={200} autoComplete="email" className="form-input" placeholder="vos@correo.com" /></label>
          <label className="form-label sm:col-span-2">Motivo
            <select name="topic" required defaultValue="" className="form-input">
              <option value="" disabled>Seleccioná un motivo</option>
              <option value="consulta">Consulta general</option>
              <option value="tecnico">Problema técnico</option>
              <option value="cuenta">Cuenta o acceso</option>
              <option value="publicacion">Avisos y publicaciones</option>
              <option value="reclamo">Reclamo o reporte</option>
              <option value="otro">Otro</option>
            </select>
          </label>
          <label className="form-label sm:col-span-2">Mensaje<textarea required name="message" minLength={10} maxLength={3000} rows={4} className="form-input resize-y" placeholder="Contanos cómo podemos ayudarte…" /></label>
          <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true"><label>No completar<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
          {status === "error" && <p role="alert" className="rounded-lg border border-[var(--altora-border)] bg-[var(--altora-black)] p-3 text-xs leading-5 text-[var(--altora-ivory)] sm:col-span-2">{error}</p>}
          <button type="submit" disabled={status === "sending"} className="rounded-[7px] bg-[var(--altora-champagne)] px-5 py-3 text-sm font-bold text-[var(--altora-black)] transition-colors hover:bg-[#E8D4A8] disabled:cursor-wait disabled:opacity-60 sm:col-span-2">{status === "sending" ? "Enviando…" : "Enviar mensaje"}</button>
          <p className="text-[10px] leading-5 text-[var(--altora-muted)] sm:col-span-2">Usaremos tus datos únicamente para gestionar y responder esta solicitud.</p>
        </form>
      )}
    </div>
  );
}
