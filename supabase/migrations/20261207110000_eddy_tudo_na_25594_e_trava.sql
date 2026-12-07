-- 1) Tudo que estava nas matrículas antigas do Eddy Merckx (25592 e 13421) passa para a 25594.
-- 2) Trava: se o celular ainda enviar com a 25592, o banco grava na 25594 e não recria o cadastro antigo.
-- Idempotente (pode rodar mais de uma vez).

-- ── Matrículas substituídas ─────────────────────────────────────────────────
-- Só redireciona quando o nome também confere, para não atingir outra pessoa que venha a receber o mesmo número.
create table if not exists public.matriculas_substituidas (
  de           text primary key,
  para         text not null,
  nome_prefixo text not null
);
alter table public.matriculas_substituidas enable row level security;
revoke all on public.matriculas_substituidas from anon, authenticated;

create or replace function public.redirecionar_matricula_substituida()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome text := coalesce(to_jsonb(new) ->> 'observador', to_jsonb(new) ->> 'nome_completo', '');
  v_para text;
begin
  select s.para into v_para
    from public.matriculas_substituidas s
   where s.de = new.matricula
     and v_nome ilike s.nome_prefixo || '%'
     and exists (select 1 from public.employees e where e.matricula = s.para);
  if v_para is null then
    return new;
  end if;
  if tg_table_name = 'employees' then
    return null; -- não recria o cadastro antigo
  end if;
  new.matricula := v_para;
  return new;
end;
$$;

drop trigger if exists trg_matricula_substituida on public.employees;
create trigger trg_matricula_substituida before insert on public.employees
  for each row execute function public.redirecionar_matricula_substituida();

drop trigger if exists trg_matricula_substituida on public.checklist_submissions;
create trigger trg_matricula_substituida before insert on public.checklist_submissions
  for each row execute function public.redirecionar_matricula_substituida();

drop trigger if exists trg_matricula_substituida on public.observacoes_livres;
create trigger trg_matricula_substituida before insert on public.observacoes_livres
  for each row execute function public.redirecionar_matricula_substituida();

drop trigger if exists trg_matricula_substituida on public.user_observations;
create trigger trg_matricula_substituida before insert on public.user_observations
  for each row execute function public.redirecionar_matricula_substituida();

insert into public.matriculas_substituidas (de, para, nome_prefixo)
values ('25592', '25594', 'eddy')
on conflict (de) do update set para = excluded.para, nome_prefixo = excluded.nome_prefixo;

-- ── Mover o que já existe ───────────────────────────────────────────────────
do $$
declare
  v_para constant text := '25594';
  v_de text;
  t record;
begin
  if not exists (select 1 from public.employees where matricula = v_para) then
    raise exception 'A matrícula % não existe.', v_para;
  end if;

  foreach v_de in array array['25592', '13421'] loop
    delete from public.metas_individual_fixa
     where matricula = v_de and exists (select 1 from public.metas_individual_fixa where matricula = v_para);
    delete from public.individual_goal_overrides o
     where o.matricula = v_de and exists (
       select 1 from public.individual_goal_overrides n where n.matricula = v_para and n.ano = o.ano and n.mes = o.mes);

    -- toda coluna de matrícula (inclui, por exemplo, a quem a não conformidade foi atribuída)
    for t in
      select c.table_name, c.column_name
      from information_schema.columns c
      join information_schema.tables tb
        on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
      where c.table_schema = 'public' and c.column_name like '%matricula%'
        and c.data_type in ('text', 'character varying') and c.table_name <> 'employees'
    loop
      execute format('update public.%I set %I = $1 where %I = $2', t.table_name, t.column_name, t.column_name)
        using v_para, v_de;
    end loop;

    delete from public.employees where matricula = v_de and nome_completo ilike 'eddy%';
  end loop;
end $$;
