-- O cadastro histórico "Eddy" (13421) é a mesma pessoa que Eddy Merckx (25594): move o histórico para a 25594
-- e remove o 13421. Os dados do cadastro atual (base, coordenador etc.) não mudam. Tudo numa transação; idempotente.
-- Rodar depois de 20261204100000_corrigir_matricula.sql (que cria a 25594).
do $$
declare
  v_de constant text := '13421';
  v_para constant text := '25594';
  t record;
begin
  if not exists (select 1 from public.employees where matricula = v_de) then
    return; -- já foi juntado
  end if;
  if not exists (select 1 from public.employees where matricula = v_para) then
    raise exception 'A matrícula % não existe. Rode antes o SQL de correção da matrícula (25592 -> 25594).', v_para;
  end if;

  -- Metas individuais não podem repetir: quando as duas matrículas têm, vale a da atual
  delete from public.metas_individual_fixa
   where matricula = v_de and exists (select 1 from public.metas_individual_fixa where matricula = v_para);
  delete from public.individual_goal_overrides o
   where o.matricula = v_de and exists (
     select 1 from public.individual_goal_overrides n where n.matricula = v_para and n.ano = o.ano and n.mes = o.mes);

  for t in
    select c.table_name
    from information_schema.columns c
    join information_schema.tables tb
      on tb.table_schema = c.table_schema and tb.table_name = c.table_name and tb.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.column_name = 'matricula' and c.table_name <> 'employees'
  loop
    execute format('update public.%I set matricula = $1 where matricula = $2', t.table_name) using v_para, v_de;
  end loop;

  delete from public.employees where matricula = v_de;
end $$;
