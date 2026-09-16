create table public.customer_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  language text not null default 'fr' check (language in ('fr', 'ar', 'en')),
  booking_reminders boolean not null default true,
  marketing_updates boolean not null default false,
  invoice_name text check (char_length(invoice_name) <= 120),
  tax_id text check (char_length(tax_id) <= 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger customer_preferences_set_updated_at before update on public.customer_preferences
for each row execute function public.set_updated_at();

alter table public.customer_preferences enable row level security;
create policy customer_preferences_self on public.customer_preferences for all
using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert on public.customer_preferences to authenticated;
grant update (language, booking_reminders, marketing_updates, invoice_name, tax_id) on public.customer_preferences to authenticated;
