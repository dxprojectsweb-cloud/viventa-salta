interface Env {
  RESEND_API_KEY: string;
}

type SupportPayload = {
  name?: unknown;
  email?: unknown;
  topic?: unknown;
  message?: unknown;
  website?: unknown;
};

const SUPPORT_INBOX = "dxprojectsweb@gmail.com";
const ALLOWED_TOPICS = new Set([
  "consulta",
  "tecnico",
  "cuenta",
  "publicacion",
  "reclamo",
  "otro",
]);

// Best-effort per-isolate fallback. Configure a Cloudflare WAF rate-limit rule
// for a shared edge-wide limit in production (see docs/support-endpoint.md).
const attempts = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 3;

function json(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function clean(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max)
    : "";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_ATTEMPTS) {
    attempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 1000) {
    for (const [key, values] of attempts) {
      if (!values.some((time) => now - time < WINDOW_MS)) attempts.delete(key);
    }
  }
  return false;
}

export async function onRequestPost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!env.RESEND_API_KEY) {
    return json({ error: "El servicio de soporte no está configurado. Escribinos directamente por correo." }, 503);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Formato de solicitud no válido." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > 12_000) {
    return json({ error: "El mensaje supera el tamaño permitido." }, 413);
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (rateLimited(ip)) {
    return json({ error: "Alcanzaste el límite de consultas. Esperá unos minutos e intentá nuevamente." }, 429);
  }

  let payload: SupportPayload;
  try {
    payload = (await request.json()) as SupportPayload;
  } catch {
    return json({ error: "No pudimos interpretar los datos enviados." }, 400);
  }

  // Silently accept bot submissions that fill the hidden honeypot.
  if (clean(payload.website, 200)) return json({ ok: true });

  const name = clean(payload.name, 100);
  const email = clean(payload.email, 254).toLowerCase();
  const topic = clean(payload.topic, 30);
  const message = clean(payload.message, 3000);

  if (name.length < 2) return json({ error: "Ingresá tu nombre (al menos 2 caracteres)." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json({ error: "Ingresá una dirección de correo válida." }, 400);
  }
  if (!ALLOWED_TOPICS.has(topic)) return json({ error: "Seleccioná un motivo de contacto válido." }, 400);
  if (message.length < 10) return json({ error: "El mensaje debe tener al menos 10 caracteres." }, 400);

  const topicLabels: Record<string, string> = {
    consulta: "Consulta general",
    tecnico: "Problema técnico",
    cuenta: "Cuenta o acceso",
    publicacion: "Avisos y publicaciones",
    reclamo: "Reclamo o reporte",
    otro: "Otro",
  };
  const subject = `ALTORA | ${topicLabels[topic]}`;
  const textBody = [
    "Nueva consulta desde el formulario de soporte de ALTORA",
    "",
    `Nombre: ${name}`,
    `Correo: ${email}`,
    `Motivo: ${topicLabels[topic]}`,
    "",
    "Mensaje:",
    message,
  ].join("\n");

  let resendResponse: Response;
  try {
    resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: "ALTORA <onboarding@resend.dev>",
        to: [SUPPORT_INBOX],
        reply_to: email,
        subject,
        text: textBody,
        html: `<h2>Nueva consulta desde ALTORA</h2><p><strong>Nombre:</strong> ${escapeHtml(name)}</p><p><strong>Correo:</strong> ${escapeHtml(email)}</p><p><strong>Motivo:</strong> ${escapeHtml(topicLabels[topic])}</p><hr/><p>${escapeHtml(message).replace(/\n/g, "<br/>")}</p>`,
      }),
    });
  } catch {
    return json({ error: "No pudimos conectar con el servicio de correo. Intentá nuevamente más tarde." }, 502);
  }

  if (!resendResponse.ok) {
    // Do not expose provider details or secrets to the browser.
    return json({ error: "No pudimos enviar tu mensaje en este momento. Probá nuevamente o escribinos directamente por correo." }, 502);
  }

  const result = (await resendResponse.json().catch(() => null)) as { id?: string } | null;
  if (!result?.id) {
    return json({ error: "El servicio de correo no confirmó el envío. Intentá nuevamente." }, 502);
  }

  return json({ ok: true, id: result.id });
}
