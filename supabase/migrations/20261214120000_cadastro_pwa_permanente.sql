-- O que é alterado no Banco de Dados PWA passa a ser permanente.
-- Causa: a cada checklist o app do celular chamava ensure_employee, que regravava nome, gerência, base e função
-- com a cópia guardada no aparelho (às vezes de semanas atrás) e desfazia a edição feita no painel.
-- Agora o app só cria quem ainda não existe. Idempotente; o autoteste no fim cancela tudo se algo não funcionar.

begin;

-- Matrículas excluídas no painel: se o celular ainda enviar com uma delas, o cadastro volta só como inativo
-- (o checklist não se perde e a pessoa não reaparece nas listas).
create table if not exists public.employees_excluidos (
  chapa       text primary key,
  excluido_em timestamptz not null default now()
);
alter table public.employees_excluidos enable row level security;
revoke all on public.employees_excluidos from anon, authenticated;

create or replace function public.registrar_exclusao_employee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    insert into public.employees_excluidos (chapa) values (old.matricula)
    on conflict (chapa) do update set excluido_em = now();
  elsif new.ativo then
    delete from public.employees_excluidos where chapa = new.matricula; -- cadastrado de novo
  end if;
  return null;
end;
$$;

drop trigger if exists trg_employee_excluido on public.employees;
create trigger trg_employee_excluido after insert or delete on public.employees
  for each row execute function public.registrar_exclusao_employee();

create or replace function public.ensure_employee(
  p_matricula text,
  p_nome text,
  p_nome_completo text,
  p_gerencia text,
  p_base text,
  p_funcao text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Matrícula que foi corrigida: não recria o cadastro antigo (os gatilhos gravam o checklist na nova).
  if exists (
    select 1
      from public.matriculas_substituidas s
      join public.employees e on e.matricula = s.para
     where s.de = p_matricula
       and (p_nome ilike s.nome_prefixo || '%' or p_nome_completo ilike s.nome_prefixo || '%')
  ) then
    return;
  end if;

  insert into public.employees (matricula, nome, nome_completo, gerencia, base, funcao, ativo)
  values (
    p_matricula, p_nome, p_nome_completo, p_gerencia, p_base, p_funcao,
    not exists (select 1 from public.employees_excluidos x where x.chapa = p_matricula)
  )
  on conflict (matricula) do nothing;
end;
$$;

-- Esse bloqueio agora está dentro do ensure_employee. No cadastro ele descartava em silêncio até inclusão pelo painel.
drop trigger if exists trg_matricula_substituida on public.employees;

-- "Corrigir matrícula" passa a registrar a troca, para o celular com a matrícula antiga não recriar o cadastro.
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

  delete from public.matriculas_substituidas where de = v_para; -- a matrícula de destino volta a valer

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

  update public.matriculas_substituidas set para = v_para where para = v_de;
  insert into public.matriculas_substituidas (de, para, nome_prefixo)
  select v_de, v_para, split_part(btrim(nome), ' ', 1) from public.employees where matricula = v_para
  on conflict (de) do update set para = excluded.para, nome_prefixo = excluded.nome_prefixo;

  delete from public.employees where matricula = v_de;
end;
$$;

revoke all on function public.trocar_matricula_interno(text, text) from public, anon, authenticated;

-- Autoteste com um cadastro fictício. O bloco interno é sempre desfeito; qualquer falha cancela o script inteiro.
do $$
begin
  begin
    perform public.ensure_employee('TESTE-999', 'Teste', 'Teste Cadastro', 'SESMT', 'STI', 'Supervisor');
    perform public.ensure_employee('TESTE-999', 'Teste', 'Teste Cadastro', 'SESMT', 'PDT', 'Supervisor');
    if not exists (select 1 from public.employees where matricula = 'TESTE-999' and base = 'STI' and ativo) then
      raise exception 'FALHOU: o app ainda regrava o cadastro.';
    end if;

    delete from public.employees where matricula = 'TESTE-999';
    perform public.ensure_employee('TESTE-999', 'Teste', 'Teste Cadastro', 'SESMT', 'PDT', 'Supervisor');
    if exists (select 1 from public.employees where matricula = 'TESTE-999' and ativo) then
      raise exception 'FALHOU: cadastro excluído voltou como ativo.';
    end if;

    perform public.trocar_matricula_interno('TESTE-999', 'TESTE-998');
    perform public.ensure_employee('TESTE-999', 'Teste', 'Teste Cadastro', 'SESMT', 'PDT', 'Supervisor');
    if exists (select 1 from public.employees where matricula = 'TESTE-999') then
      raise exception 'FALHOU: a matrícula antiga foi recriada.';
    end if;

    raise exception 'TESTE_OK';
  exception when others then
    if sqlerrm <> 'TESTE_OK' then
      raise;
    end if;
  end;
end $$;

commit;

-- Conferência
select 'Cadastro protegido' as resultado, matricula, nome, base, gerencia, funcao
from public.employees
where matricula = '12891';
