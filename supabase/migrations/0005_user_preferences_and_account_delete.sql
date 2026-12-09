-- Phase 8: User preferences on profiles and secure self-service account deletion

alter table public.profiles
  add column if not exists default_currency text not null default 'INR',
  add column if not exists date_format text not null default 'MMM d, yyyy',
  add column if not exists theme_preference text not null default 'system'
    check (theme_preference in ('light', 'dark', 'system')),
  add column if not exists show_budget_overview boolean not null default true,
  add column if not exists show_recent_transactions boolean not null default true;

-- Secure server-side self-deletion RPC (cascades to profiles, transactions, budgets)
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Not authenticated';
  end if;

  delete from auth.users
  where id = current_user_id;
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
