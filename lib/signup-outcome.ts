// Interpreta el resultado de supabase.auth.signUp() para decidir que mostrar.
//
// Con la confirmacion de correo activa, Supabase NO devuelve error cuando el
// correo ya esta registrado: responde un usuario sin identidades ni sesion para
// no revelar que cuentas existen. Sin este control la app diria "te enviamos un
// correo" aunque no se envie ninguno.

export type SignUpResult = {
  data: { user: { identities?: unknown[] | null } | null; session: unknown | null };
  error: { message: string } | null;
};

export type SignUpOutcome =
  | { kind: "error"; message: string }
  | { kind: "already_registered" }
  | { kind: "confirm_email" }
  | { kind: "signed_in" };

export function classifySignUp(result: SignUpResult): SignUpOutcome {
  if (result.error) return { kind: "error", message: result.error.message };
  const { user, session } = result.data;
  if (!user) return { kind: "error", message: "El servicio de cuentas no devolvió el usuario creado." };
  if (Array.isArray(user.identities) && user.identities.length === 0) return { kind: "already_registered" };
  return session ? { kind: "signed_in" } : { kind: "confirm_email" };
}
