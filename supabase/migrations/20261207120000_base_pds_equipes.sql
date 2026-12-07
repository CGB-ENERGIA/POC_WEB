-- As equipes MA-PDS-O002M, MA-PDS-T001M e MA-PDS-P001M são de PDS, mas há checklists gravados com base PDT.
-- A cópia em user_observations é acertada pelo gatilho trg_sync_user_observation.
update public.checklist_submissions
   set base = 'PDS'
 where upper(trim(equipe)) in ('MA-PDS-O002M', 'MA-PDS-T001M', 'MA-PDS-P001M')
   and base is distinct from 'PDS';

update public.pwa_equipes
   set base = 'PDS', updated_at = now()
 where upper(trim(prefixo)) in ('MA-PDS-O002M', 'MA-PDS-T001M', 'MA-PDS-P001M')
   and base is distinct from 'PDS';
