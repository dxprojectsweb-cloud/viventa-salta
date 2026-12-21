-- Reporte equivalente a las advertencias de Security Advisors "SECURITY DEFINER
-- ejecutable por anon / authenticated". Solo lectura: se puede ejecutar tambien
-- en el SQL Editor de Supabase para comparar el proyecto real.
select
  p.oid::regprocedure as funcion,
  p.prosecdef as security_definer,
  has_function_privilege('anon', p.oid, 'execute') as anon_puede_ejecutar,
  has_function_privilege('authenticated', p.oid, 'execute') as authenticated_puede_ejecutar,
  coalesce(array_to_string(p.proconfig, ','), '(sin search_path fijo)') as configuracion
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef
order by 1;
