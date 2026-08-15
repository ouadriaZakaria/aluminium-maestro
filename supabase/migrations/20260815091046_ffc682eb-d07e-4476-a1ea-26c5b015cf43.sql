revoke execute on function public.has_role(uuid, public.user_role) from public, anon;
revoke execute on function public.is_staff(uuid) from public, anon;
grant execute on function public.has_role(uuid, public.user_role) to authenticated;
grant execute on function public.is_staff(uuid) to authenticated;