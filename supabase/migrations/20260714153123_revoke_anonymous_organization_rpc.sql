revoke all on function public.create_organization(text, text)
  from public, anon, authenticated, service_role;

grant execute on function public.create_organization(text, text)
  to authenticated;
