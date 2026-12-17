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

// Limite real del cuerpo de la solicitud (message admite 3000 caracteres; con
// acentos, emojis y escapes JSON 16 KB sobra y sigue siendo pequeno).
const MAX_BODY_BYTES = 16_384;
const PROVIDER_TIMEOUT_MS = 10_000;

// Best-effort per-isolate fallback. Configure a Cloudflare WAF rate-limit rule
// for a shared edge-wide limit in production (see docs/support-endpoint.md).
const attempts = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 3;

function json(data: Record<string, unknown>, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders,
    },
  });
}

// Campos de una sola linea: elimina todos los caracteres de control.
function clean(value: unknown, max: number): string {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, max)
    : "";
}

// Mensaje: conserva saltos de linea y tabulaciones (los renglones del usuario),
// normaliza \r\n y elimina el resto de los caracteres de control.
function cleanMultiline(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, max);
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

// Lee el cuerpo como mucho `maxBytes`; devuelve null si lo supera. A diferencia
// de Content-Length (declarado por el cliente), esto tambien cubre cuerpos
// enviados por fragmentos (chunked).
async function readLimitedText(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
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

// Direccion simple: sin espacios ni caracteres que permitan armar "Nombre <a@b>",
// listas separadas por coma, etc. en el campo reply_to.
const EMAIL_PATTERN = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]{2,}$/;

async function handlePost({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (!env.RESEND_API_KEY) {
    return json({ error: "El servicio de soporte no está configurado. Escribinos directamente por correo." }, 503);
  }

  // Solo aceptamos solicitudes del propio sitio. Si el navegador envia Origin y
  // no coincide con el host que atiende la funcion, se rechaza. Sin Origin
  // (curl, pruebas de servidor) se sigue permitiendo: no es una credencial,
  // solo una barrera contra formularios incrustados en otros sitios.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: "Origen de la solicitud no permitido." }, 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ error: "Formato de solicitud no válido." }, 415);
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES) {
    return json({ error: "El mensaje supera el tamaño permitido." }, 413);
  }

  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (rateLimited(ip)) {
    return json({ error: "Alcanzaste el límite de consultas. Esperá unos minutos e intentá nuevamente." }, 429);
  }

  const raw = await readLimitedText(request, MAX_BODY_BYTES);
  if (raw === null) {
    return json({ error: "El mensaje supera el tamaño permitido." }, 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json({ error: "No pudimos interpretar los datos enviados." }, 400);
  }
  // JSON valido pero que no es un objeto (null, numeros, listas, texto).
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return json({ error: "No pudimos interpretar los datos enviados." }, 400);
  }
  const payload = parsed as SupportPayload;

  // Silently accept bot submissions that fill the hidden honeypot.
  if (clean(payload.website, 200)) return json({ ok: true });

  const name = clean(payload.name, 100);
  const email = clean(payload.email, 254).toLowerCase();
  const topic = clean(payload.topic, 30);
  const message = cleanMultiline(payload.message, 3000);

  if (name.length < 2) return json({ error: "Ingresá tu nombre (al menos 2 caracteres)." }, 400);
  if (!EMAIL_PATTERN.test(email)) {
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
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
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
    console.error("support: no se pudo conectar con Resend (red o tiempo de espera)");
    return json({ error: "No pudimos conectar con el servicio de correo. Intentá nuevamente más tarde." }, 502);
  }

  if (!resendResponse.ok) {
    // Registro para diagnostico en Cloudflare (Functions > Real-time logs): solo
    // el estado y el nombre del error de Resend, nunca la clave ni los datos
    // del formulario. Al navegador no se le exponen detalles del proveedor.
    const detail = (await resendResponse.json().catch(() => null)) as { name?: string; message?: string } | null;
    console.error(
      "support: Resend rechazo el envio",
      resendResponse.status,
      String(detail?.name ?? "").slice(0, 60),
      String(detail?.message ?? "").slice(0, 200),
    );
    return json({ error: "No pudimos enviar tu mensaje en este momento. Probá nuevamente o escribinos directamente por correo." }, 502);
  }

  const result = (await resendResponse.json().catch(() => null)) as { id?: string } | null;
  if (!result?.id) {
    console.error("support: Resend respondio 2xx sin id de envio");
    return json({ error: "El servicio de correo no confirmó el envío. Intentá nuevamente." }, 502);
  }

  return json({ ok: true, id: result.id });
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  try {
    return await handlePost(context);
  } catch {
    // Ultima red de seguridad: nunca devolver una pagina de error de Cloudflare.
    console.error("support: error inesperado en la funcion");
    return json({ error: "Ocurrió un error inesperado. Intentá nuevamente más tarde." }, 500);
  }
}

// Cualquier otro metodo (GET, PUT, OPTIONS...) responde 405. onRequestPost tiene
// prioridad para POST.
export function onRequest(): Response {
  return json({ error: "Método no permitido." }, 405, { allow: "POST" });
}
