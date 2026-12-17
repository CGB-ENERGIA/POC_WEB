-- Chave de leitura para automações (ex.: Dia da Segurança contar os POC das quartas-feiras).
-- A chave NÃO dá acesso às tabelas: só permite chamar api_poc_quartas, que devolve a lista de checklists do período
-- (sem fotos, respostas nem membros). Somente leitura por construção, com revogação (ativa = false).
-- O banco guarda apenas o hash da chave; ela é criada à parte (ver o comando no chat) e aparece uma única vez.

begin;

create table if not exists public.chaves_api_leitura (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null,
  hash        text not null unique,
  ativa       boolean not null default true,
  criada_em   timestamptz not null default now(),
  ultimo_uso  timestamptz
);
alter table public.chaves_api_leitura enable row level security;
revoke all on public.chaves_api_leitura from anon, authenticated;

create or replace function public.api_poc_quartas(
  p_chave text,
  p_inicio date,
  p_fim date,
  p_somente_quartas boolean default true,
  p_status text[] default array['aprovado', 'pendente']
) returns table (
  id uuid,
  dia_poc date,
  data_inspecao timestamptz,
  data_envio timestamptz,
  matricula text,
  observador text,
  gerencia text,
  coordenador text,
  base text,
  equipe text,
  auditagem text,
  status text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  select k.id into v_id
    from public.chaves_api_leitura k
   where k.ativa and k.hash = encode(sha256(convert_to(coalesce(p_chave, ''), 'UTF8')), 'hex');
  if v_id is null then
    raise exception 'Chave inválida.' using errcode = '28000';
  end if;
  if p_inicio is null or p_fim is null or p_fim < p_inicio or p_fim - p_inicio > 400 then
    raise exception 'Informe um período válido de até 400 dias.' using errcode = '22023';
  end if;

  update public.chaves_api_leitura set ultimo_uso = now() where chaves_api_leitura.id = v_id;

  -- Dia do POC = dia da inspeção (data da foto, quando anterior ao envio, como no painel); senão o dia do envio. Horário de Maranhão.
  return query
  select s.id,
         (r.d at time zone 'America/Fortaleza')::date,
         r.d,
         s.data,
         s.matricula,
         s.observador,
         e.gerencia,
         e.coordenador,
         s.base,
         s.equipe,
         s.auditagem,
         s.status
    from public.checklist_submissions s
   cross join lateral (
     select case
              when (s.resumo ->> 'dataFoto') ~ '^\d{4}-\d{2}-\d{2}T' and (s.resumo ->> 'dataFoto')::timestamptz < s.data
              then (s.resumo ->> 'dataFoto')::timestamptz
              else s.data
            end as d
   ) r
    left join public.employees e on e.matricula = s.matricula
   where s.status = any (p_status)
     and (r.d at time zone 'America/Fortaleza')::date between p_inicio and p_fim
     and (not p_somente_quartas or extract(dow from (r.d at time zone 'America/Fortaleza')) = 3)
   order by r.d;
end;
$$;

revoke all on function public.api_poc_quartas(text, date, date, boolean, text[]) from public;
grant execute on function public.api_poc_quartas(text, date, date, boolean, text[]) to anon, authenticated;

-- Autoteste: chave certa funciona, chave errada e chave revogada são recusadas. Tudo desfeito no final.
do $$
begin
  begin
    insert into public.chaves_api_leitura (nome, hash)
    values ('teste', encode(sha256(convert_to('chave-de-teste', 'UTF8')), 'hex'));

    perform count(*) from public.api_poc_quartas('chave-de-teste', current_date - 30, current_date);

    begin
      perform count(*) from public.api_poc_quartas('chave-errada', current_date - 30, current_date);
      raise exception 'FALHOU: aceitou chave errada.';
    exception when sqlstate '28000' then null;
    end;

    update public.chaves_api_leitura set ativa = false where nome = 'teste';
    begin
      perform count(*) from public.api_poc_quartas('chave-de-teste', current_date - 30, current_date);
      raise exception 'FALHOU: aceitou chave revogada.';
    exception when sqlstate '28000' then null;
    end;

    raise exception 'TESTE_OK';
  exception when others then
    if sqlerrm <> 'TESTE_OK' then
      raise;
    end if;
  end;
end $$;

commit;

select 'Função criada' as resultado, count(*) as chaves_cadastradas from public.chaves_api_leitura;
