import test from "node:test";
import assert from "node:assert/strict";
import { isSecretKey, resolveSupabaseConfig } from "../lib/supabase-config.ts";
import { classifySignUp } from "../lib/signup-outcome.ts";

const URL = "https://proyecto.supabase.co";
const PUBLISHABLE = "sb_publishable_abc123";
const jwt = (role) => {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ role })}.firma`;
};

test("variables ausentes: no configurado, nombra las variables y no inventa valores", () => {
  const result = resolveSupabaseConfig({});
  assert.equal(result.configured, false);
  assert.equal(result.reason, "missing");
  assert.deepEqual(result.missing.length, 2);
  assert.match(result.message, /NEXT_PUBLIC_SUPABASE_URL/);
  assert.match(result.message, /PUBLISHABLE_KEY o NEXT_PUBLIC_SUPABASE_ANON_KEY/);
});

test("solo falta la clave o solo falta la URL", () => {
  assert.deepEqual(resolveSupabaseConfig({ url: URL }).missing.length, 1);
  assert.match(resolveSupabaseConfig({ anonKey: "x" }).message, /NEXT_PUBLIC_SUPABASE_URL/);
});

test("valores en blanco o con espacios cuentan como ausentes", () => {
  assert.equal(resolveSupabaseConfig({ url: "  ", anonKey: "\n" }).configured, false);
});

test("cliente configurado con la clave publishable moderna", () => {
  const result = resolveSupabaseConfig({ url: URL, publishableKey: PUBLISHABLE });
  assert.deepEqual(result, { configured: true, url: URL, key: PUBLISHABLE });
});

test("compatibilidad: sigue funcionando solo con ANON_KEY", () => {
  const anon = jwt("anon");
  assert.equal(resolveSupabaseConfig({ url: URL, anonKey: anon }).key, anon);
});

test("si estan ambas, gana la publishable", () => {
  assert.equal(resolveSupabaseConfig({ url: URL, publishableKey: PUBLISHABLE, anonKey: jwt("anon") }).key, PUBLISHABLE);
});

test("se recortan espacios y saltos de linea al pegar valores", () => {
  const result = resolveSupabaseConfig({ url: ` ${URL}\n`, publishableKey: ` ${PUBLISHABLE} ` });
  assert.equal(result.configured, true);
  assert.equal(result.url, URL);
  assert.equal(result.key, PUBLISHABLE);
});

test("URL invalida o sin https es rechazada (localhost http permitido)", () => {
  assert.equal(resolveSupabaseConfig({ url: "no-es-url", publishableKey: PUBLISHABLE }).reason, "invalid_url");
  assert.equal(resolveSupabaseConfig({ url: "http://proyecto.supabase.co", publishableKey: PUBLISHABLE }).reason, "invalid_url");
  assert.equal(resolveSupabaseConfig({ url: "http://localhost:54321", publishableKey: PUBLISHABLE }).configured, true);
});

test("claves secretas se bloquean: service_role (JWT) y sb_secret_", () => {
  assert.equal(isSecretKey(jwt("service_role")), true);
  assert.equal(isSecretKey("sb_secret_xyz"), true);
  assert.equal(isSecretKey(jwt("anon")), false);
  assert.equal(isSecretKey(PUBLISHABLE), false);
  assert.equal(isSecretKey("no.es.jwt"), false);
  for (const variable of ["publishableKey", "anonKey"]) {
    const result = resolveSupabaseConfig({ url: URL, [variable]: jwt("service_role") });
    assert.equal(result.configured, false);
    assert.equal(result.reason, "secret_key");
    assert.ok(!result.message.includes("firma"));
  }
});

test("el mensaje de configuracion nunca contiene valores de las variables", () => {
  const result = resolveSupabaseConfig({ url: "http://inseguro.example", publishableKey: PUBLISHABLE });
  assert.ok(!result.message.includes("inseguro.example"));
  assert.ok(!result.message.includes(PUBLISHABLE));
});

const user = (identities) => ({ identities });

test("signUp con error de Auth", () => {
  const outcome = classifySignUp({ data: { user: null, session: null }, error: { message: "Password should be at least 6 characters" } });
  assert.deepEqual(outcome, { kind: "error", message: "Password should be at least 6 characters" });
});+
test("signUp con error de base de datos (perfil no creado por el trigger)", () => {
  const outcome = classifySignUp({ data: { user: null, session: null }, error: { message: "Database error saving new user" } });
  assert.equal(outcome.kind, "error");
});

test("signUp exitoso SIN sesion: hay que confirmar el correo", () => {
  assert.deepEqual(classifySignUp({ data: { user: user([{ id: "1" }]), session: null }, error: null }), { kind: "confirm_email" });
});

test("signUp exitoso CON sesion (confirmacion desactivada): sesion iniciada", () => {
  assert.deepEqual(classifySignUp({ data: { user: user([{ id: "1" }]), session: { access_token: "t" } }, error: null }), { kind: "signed_in" });
});

test("correo ya registrado: Supabase no da error pero devuelve identities vacio", () => {
  assert.deepEqual(classifySignUp({ data: { user: user([]), session: null }, error: null }), { kind: "already_registered" });
});

test("respuesta sin usuario ni error no se interpreta como exito", () => {
  assert.equal(classifySignUp({ data: { user: null, session: null }, error: null }).kind, "error");
});

test("usuario sin campo identities (versiones antiguas) se trata como alta normal", () => {
  assert.equal(classifySignUp({ data: { user: {}, session: null }, error: null }).kind, "confirm_email");
});
