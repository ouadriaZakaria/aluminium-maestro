create or replace function public.prochain_numero_devis()
returns text
language sql
volatile
security invoker
set search_path = public
as $$
  select 'DEV-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.seq_devis')::text, 6, '0');
$$;

create or replace function public.prochain_numero_facture()
returns text
language sql
volatile
security invoker
set search_path = public
as $$
  select 'FAC-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.seq_facture')::text, 6, '0');
$$;

revoke execute on function public.prochain_numero_devis() from public, anon;
revoke execute on function public.prochain_numero_facture() from public, anon;
grant execute on function public.prochain_numero_devis() to authenticated;
grant execute on function public.prochain_numero_facture() to authenticated;