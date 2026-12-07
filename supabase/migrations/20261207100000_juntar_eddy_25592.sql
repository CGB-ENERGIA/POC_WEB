-- O cadastro 25592 do Eddy Merckx voltou a ser criado (o app de campo ainda usava essa matrícula).
-- Move o que foi registrado nele para a matrícula correta (25594) e remove o 25592. Idempotente.
do $$
declare
  v_de constant text := '25592';
  v_para constant text := '25594';
  t record;
begin
  if not exists (select 1 from public.employees where matricula = v_de and nome_completo ilike 'eddy%') then
    return;
  end if;
  if not exists (select 1 from public.employees where matricula = v_para) then
    raise exception 'A matrícula % não existe.', v_para;
  end if;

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
