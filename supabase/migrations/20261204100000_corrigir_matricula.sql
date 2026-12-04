-- Corrigir a matrícula de um funcionário sem perder o histórico. A matrícula é a chave do cadastro e os checklists
-- apontam para ela, por isso o painel não conseguia excluir nem trocar. Aqui o banco cria o cadastro com a matrícula
-- certa, move tudo que usa a antiga (toda tabela pública com a coluna "matricula") e remove o cadastro errado.
-- Tudo numa transação: se qualquer passo falhar, nada muda.

create or replace function public.trocar_matricula_interno(p_de text, p_para text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_de text := btrim(coalesce(p_de, ''));
  v_para text := btrim(coalesce(p_para, ''));
  t record;
begin
  if v_de = '' or v_para = '' then
    raise exception 'Informe a matrícula atual e a nova.';
  end if;
  if v_de = v_para then
    return;
  end if;
  if not exists (select 1 from public.employees where matricula = v_de) then
    raise exception 'Matrícula % não encontrada.', v_de;
  end if;
  if exists (select 1 from public.employees where matricula = v_para) then
    raise exception 'Já existe um funcionário com a matrícula %.', v_para;
  end if;

  insert into public.employees
  select (jsonb_populate_record(e, jsonb_build_object('matricula', v_para, 'updated_at', now()))).*
  from public.employees e
  where e.matricula = v_de;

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
end;
$$;

revoke all on function public.trocar_matricula_interno(text, text) from public, anon, authenticated;

-- Versão chamada pelo painel: só administradores (mesma regra da tela Banco de Dados PWA).
create or replace function public.corrigir_matricula(p_de text, p_para text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_portal text := auth.jwt() -> 'app_metadata' -> 'portal_roles' ->> 'poc-web';
begin
  if not (
    public.eh_admin_mestre(auth.email())
    or v_portal = 'admin'
    or (v_portal is null and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  ) then
    raise exception 'Só administradores podem corrigir a matrícula.';
  end if;
  perform public.trocar_matricula_interno(p_de, p_para);
end;
$$;

revoke all on function public.corrigir_matricula(text, text) from public, anon;
grant execute on function public.corrigir_matricula(text, text) to authenticated;

-- Eddy Merckx foi cadastrado com 25592; a matrícula correta é 25594. Idempotente.
do $$
begin
  if exists (select 1 from public.employees where matricula = '25592' and nome_completo ilike 'eddy%')
     and not exists (select 1 from public.employees where matricula = '25594') then
    perform public.trocar_matricula_interno('25592', '25594');
  end if;
end $$;
