-- Checklists gravados com base diferente da base do cadastro da equipe (pwa_equipes), a maioria do histórico importado.
-- Guarda o valor antigo antes de alterar. A cópia em user_observations é acertada pelo gatilho trg_sync_user_observation.
create table public.backup_base_checklists_20261207 as
select s.id, s.equipe, s.base as base_antiga, upper(trim(e.base)) as base_nova
  from public.checklist_submissions s
  join public.pwa_equipes e on upper(trim(e.prefixo)) = upper(trim(s.equipe))
 where upper(trim(e.base)) in ('BCB', 'BDC', 'ITM', 'PDS', 'PDT', 'STI')
   and s.base is distinct from upper(trim(e.base));

alter table public.backup_base_checklists_20261207 enable row level security;
revoke all on public.backup_base_checklists_20261207 from anon, authenticated;

update public.checklist_submissions s
   set base = b.base_nova
  from public.backup_base_checklists_20261207 b
 where s.id = b.id;
