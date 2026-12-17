-- Endurece los permisos de EXECUTE de las funciones SECURITY DEFINER del
-- esquema public, a partir de las advertencias de Security Advisors:
--
--   * public.create_profile_for_new_user()  ejecutable por anon y authenticated
--   * public.rls_auto_enable()              ejecutable por anon y authenticated
--   * public.current_member_role()          ejecutable por authenticated
--
-- Solo REVOCA permisos de ejecucion directa. No cambia el cuerpo de ninguna
-- funcion, ni politicas RLS, tablas o datos.
--
-- Por que es seguro:
--   * create_profile_for_new_user() es una funcion de trigger. PostgreSQL
--     comprueba EXECUTE al crear el trigger, no cada vez que se dispara, por lo
--     que el alta de usuarios (Auth) sigue creando el perfil.
--   * rls_auto_enable() es una funcion de event trigger que crea Supabase; se
--     ejecuta por el propio event trigger, no por llamadas de la API.
--   * current_member_role() SE MANTIENE para el rol authenticated: las politicas
--     RLS de listings e inquiries la evaluan con los permisos de quien consulta.
--     Su advertencia queda aceptada y documentada en docs/backend-validation.md.
--
-- Es idempotente y tolera que alguna funcion no exista en el entorno.

do $$
begin
  if to_regprocedure('public.create_profile_for_new_user()') is not null then
    revoke execute on function public.create_profile_for_new_user() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.purge_expired_demo_accounts()') is not null then
    revoke execute on function public.purge_expired_demo_accounts() from public, anon, authenticated;
  end if;

  if to_regprocedure('public.current_member_role()') is not null then
    revoke execute on function public.current_member_role() from public, anon;
    grant execute on function public.current_member_role() to authenticated;
  end if;
end
$$;
