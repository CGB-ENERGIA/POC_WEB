-- Observadores e equipes de GOMAN e GSTC da base PDS passam para o coordenador Thiago F.
-- Mexe no cadastro atual (employees, pwa_equipes) e no histórico usado pelas equipes fora do cadastro.
-- Coordenadores e gerentes não são reatribuídos. A coluna "gerente" não é alterada.
-- Guarda o coordenador anterior antes de alterar. Idempotente.

create table if not exists public.backup_coord_pds_20261214 (
  origem             text not null,
  chave              text not null,
  coordenador_antigo text,
  salvo_em           timestamptz not null default now()
);
alter table public.backup_coord_pds_20261214 enable row level security;
revoke all on public.backup_coord_pds_20261214 from anon, authenticated;

insert into public.backup_coord_pds_20261214 (origem, chave, coordenador_antigo)
select 'observador', matricula, coordenador
  from public.employees
 where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coalesce(funcao, '') !~* '(coordenador|gerente)' and coalesce(nome, '') <> 'Thiago F.'
   and coordenador is distinct from 'Thiago F.'
union all
select 'equipe', prefixo, coordenador
  from public.pwa_equipes
 where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coordenador is distinct from 'Thiago F.'
union all
select 'equipe_historico', prefixo, coordenador
  from public.equipes_coordenacao_historico
 where (upper(btrim(base)) = 'PDS' or (base is null and upper(prefixo) like 'MA-PDS-%'))
   and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coordenador is distinct from 'Thiago F.';

update public.employees set coordenador = 'Thiago F.', updated_at = now()
 where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coalesce(funcao, '') !~* '(coordenador|gerente)' and coalesce(nome, '') <> 'Thiago F.'
   and coordenador is distinct from 'Thiago F.';

update public.pwa_equipes set coordenador = 'Thiago F.', updated_at = now()
 where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coordenador is distinct from 'Thiago F.';

update public.equipes_coordenacao_historico set coordenador = 'Thiago F.'
 where (upper(btrim(base)) = 'PDS' or (base is null and upper(prefixo) like 'MA-PDS-%'))
   and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coordenador is distinct from 'Thiago F.';

-- Conferência: a coluna "coordenador" deve mostrar só Thiago F.
select tipo, gerencia, coordenador, gerente, count(*) as quantidade
  from (
    select 'observador' as tipo, upper(btrim(gerencia)) as gerencia, coordenador, gerente
      from public.employees
     where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
       and coalesce(funcao, '') !~* '(coordenador|gerente)' and coalesce(nome, '') <> 'Thiago F.'
    union all
    select 'equipe', upper(btrim(gerencia)), coordenador, gerente
      from public.pwa_equipes
     where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
  ) x
 group by 1, 2, 3, 4
 order by 1, 2, 3, 4;
