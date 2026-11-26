-- Record when the user accepted Terms + Privacy and confirmed age (18+ or guardian consent), at profile completion.
alter table public.profiles add column terms_accepted_at timestamptz;
grant update (terms_accepted_at) on public.profiles to authenticated;
