-- Envio repetido do mesmo checklist (toques repetidos em Finalizar): cada cópia chegava com um id próprio e entrava
-- como pendente, contando na meta até alguém reprovar à mão. A correção no app (um id por preenchimento) não alcança
-- celulares que ainda estão na versão antiga, por isso a trava fica no banco.
--
-- Regra: mesmo observador, mesma equipe e mesma auditagem, com data a menos de 60 segundos de outro checklist que não
-- está reprovado → entra já como reprovado ("Envio repetido"), sem perder nada (um administrador pode reverter).
-- Só vale para envios do app (com client_id) e recentes: importação de histórico não é afetada.
create or replace function public.marcar_checklist_repetido()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.client_id is null or new.data < now() - interval '35 days' then
    return new;
  end if;
  -- cópias podem chegar ao mesmo tempo: uma de cada vez por observador/equipe
  perform pg_advisory_xact_lock(hashtextextended(
    coalesce(new.matricula, '') || '|' || upper(btrim(coalesce(new.equipe, ''))) || '|' || coalesce(new.auditagem, ''), 0));
  if exists (
    select 1 from public.checklist_submissions s
    where s.matricula = new.matricula
      and s.auditagem = new.auditagem
      and upper(btrim(coalesce(s.equipe, ''))) = upper(btrim(coalesce(new.equipe, '')))
      and s.client_id is distinct from new.client_id
      and s.data between new.data - interval '60 seconds' and new.data + interval '60 seconds'
      and s.status <> 'reprovado'
  ) then
    new.status := 'reprovado';
    new.comentario_analise := 'Envio repetido do mesmo checklist (marcado automaticamente).';
    new.analisado_por := 'Sistema';
    new.data_analise := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_marcar_checklist_repetido on public.checklist_submissions;
create trigger trg_marcar_checklist_repetido
  before insert on public.checklist_submissions
  for each row execute function public.marcar_checklist_repetido();
