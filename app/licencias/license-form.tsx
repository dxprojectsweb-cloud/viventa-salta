"use client";

import { useState, type FormEvent } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { licenseModels, type LicenseModel } from "./license-data";

type Status = "idle" | "sending" | "sent" | "error";

export default function LicenseForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (String(formData.get("website") ?? "").trim()) {
      setStatus("sent");
      form.reset();
      return;
    }

    if (!supabase) {
      setStatus("error");
      setError("El formulario se activa al conectar Supabase.");
      return;
    }

    setStatus("sending");
    const phone = String(formData.get("phone") ?? "").trim();
    const { error: insertError } = await supabase.from("license_leads").insert({
      company: String(formData.get("company") ?? "").trim(),
      contact_name: String(formData.get("contactName") ?? "").trim(),
      email: String(formData.get("email") ?? "").trim(),
      phone: phone || null,
      license_model: String(formData.get("licenseModel") ?? "use") as LicenseModel,
      message: String(formData.get("message") ?? "").trim(),
    });

    if (insertError) {
      setStatus("error");
      setError(`No se pudo enviar tu consulta: ${insertError.message}`);
      return;
    }
    setStatus("sent");
    form.reset();
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-[8px] border border-[#9F233D] bg-[#35101D] p-6 text-[14px] leading-6 text-[#F4EBDD]">
        <strong>¡Gracias!</strong> Recibimos tu consulta y te vamos a responder por correo.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-2">
      {!isSupabaseConfigured && (
        <p role="status" className="rounded-lg bg-[#35101D] p-3 text-[12px] text-[#D8B978] sm:col-span-2">
          Vista de presentación: el envío se activa al conectar Supabase.
        </p>
      )}
      <label className="form-label">Empresa<input required name="company" minLength={2} maxLength={120} autoComplete="organization" className="form-input" placeholder="Nombre de tu empresa" /></label>
      <label className="form-label">Nombre y apellido<input required name="contactName" minLength={2} maxLength={100} autoComplete="name" className="form-input" placeholder="Tu nombre" /></label>
      <label className="form-label">Correo electrónico<input required name="email" type="email" maxLength={200} autoComplete="email" className="form-input" placeholder="vos@empresa.com" /></label>
      <label className="form-label">Teléfono (opcional)<input name="phone" type="tel" maxLength={40} autoComplete="tel" className="form-input" placeholder="+54 9 ..." /></label>
      <label className="form-label sm:col-span-2">Modelo que te interesa
        <select required name="licenseModel" defaultValue="use" className="form-input">
          {licenseModels.map((model) => <option key={model.id} value={model.id}>{model.title}</option>)}
        </select>
      </label>
      <label className="form-label sm:col-span-2">Mensaje<textarea required name="message" minLength={10} maxLength={2000} rows={4} className="form-input resize-y" placeholder="Contanos qué necesitás y cómo imaginás la colaboración" /></label>
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label>No completar este campo<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {status === "error" && <p role="alert" className="rounded-lg bg-[#35101D] p-3 text-[12px] text-[#F4EBDD] sm:col-span-2">{error}</p>}
      <button type="submit" disabled={status === "sending"} className="rounded-[7px] bg-[#D8B978] px-4 py-3 text-[13px] font-bold text-white hover:bg-[#C6A45E] disabled:opacity-60 sm:col-span-2">
        {status === "sending" ? "Enviando…" : "Solicitar una demo"}
      </button>
      <p className="text-[11px] leading-5 text-[#D8B978] sm:col-span-2">Usamos estos datos solo para responder tu consulta comercial. Enviar el formulario no genera ninguna obligación para ninguna de las partes.</p>
    </form>
  );
}
