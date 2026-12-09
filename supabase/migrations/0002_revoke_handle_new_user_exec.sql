-- Restrict SECURITY DEFINER trigger function from direct RPC execution
revoke execute on function public.handle_new_user() from public, anon, authenticated;
