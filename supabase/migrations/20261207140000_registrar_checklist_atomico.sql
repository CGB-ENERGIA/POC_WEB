-- Checklist chegava pela metade (só o cabeçalho, sem respostas e fotos) quando o envio parava no meio.
-- registrar_checklist grava tudo numa única transação; também completa um envio que ficou incompleto.
-- SECURITY INVOKER: vale a mesma permissão (RLS) que o app já tem, sem acesso novo.
create or replace function public.registrar_checklist(p_checklist jsonb, p_respostas jsonb, p_fotos jsonb)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_client uuid := (p_checklist ->> 'client_id')::uuid;
  v_id uuid;
begin
  if v_client is null then
    raise exception 'client_id obrigatorio';
  end if;

  select id into v_id from public.checklist_submissions where client_id = v_client;

  if v_id is null then
    if coalesce((p_checklist -> 'resumo' ->> 'total')::int, 0) > 0
       and jsonb_array_length(coalesce(p_respostas, '[]'::jsonb)) = 0 then
      raise exception 'checklist sem respostas';
    end if;
    begin
      insert into public.checklist_submissions
        (client_id, matricula, observador, auditagem, data, base, equipe, membros, resumo)
      select v_client, c.matricula, c.observador, c.auditagem, c.data, c.base, c.equipe,
             coalesce(c.membros, '[]'::jsonb), coalesce(c.resumo, '{}'::jsonb)
        from jsonb_to_record(p_checklist) as c(
          matricula text, observador text, auditagem text, data timestamptz,
          base text, equipe text, membros jsonb, resumo jsonb)
      returning id into v_id;
    exception when unique_violation then
      select id into v_id from public.checklist_submissions where client_id = v_client;
    end;
  end if;

  insert into public.checklist_responses
    (submission_id, pergunta_id, categoria, pergunta, gravidade, peso, resposta, observacao,
     foto_r2_key, resolvido, itens, atribuido_tipo, atribuido_nome, atribuido_matricula)
  select v_id, r.pergunta_id, r.categoria, r.pergunta, r.gravidade, r.peso, r.resposta, r.observacao,
         r.foto_r2_key, r.resolvido, r.itens, r.atribuido_tipo, r.atribuido_nome, r.atribuido_matricula
    from jsonb_to_recordset(coalesce(p_respostas, '[]'::jsonb)) as r(
      pergunta_id text, categoria text, pergunta text, gravidade text, peso int, resposta text, observacao text,
      foto_r2_key text, resolvido boolean, itens jsonb, atribuido_tipo text, atribuido_nome text, atribuido_matricula text)
  on conflict (submission_id, pergunta_id) do nothing;

  if not exists (select 1 from public.checklist_photos where submission_id = v_id) then
    insert into public.checklist_photos (submission_id, tipo, r2_key, sort_order, sha256, dhash)
    select v_id, f.tipo, f.r2_key, f.sort_order, f.sha256, f.dhash
      from jsonb_to_recordset(coalesce(p_fotos, '[]'::jsonb)) as f(
        tipo text, r2_key text, sort_order int, sha256 text, dhash text);
  end if;

  return v_id;
end;
$$;

revoke all on function public.registrar_checklist(jsonb, jsonb, jsonb) from public;
grant execute on function public.registrar_checklist(jsonb, jsonb, jsonb) to anon, authenticated;

-- Motivo das falhas de envio informadas pelo app, para não depender do print do celular.
create table if not exists public.app_erros_envio (
  id bigint generated always as identity primary key,
  client_id uuid,
  matricula text,
  equipe text,
  tentativa int,
  mensagem text not null,
  criado_em timestamptz not null default now()
);
alter table public.app_erros_envio enable row level security;
drop policy if exists app_erros_envio_insert on public.app_erros_envio;
create policy app_erros_envio_insert on public.app_erros_envio
  for insert to anon, authenticated with check (char_length(mensagem) <= 500);
drop policy if exists app_erros_envio_select on public.app_erros_envio;
create policy app_erros_envio_select on public.app_erros_envio
  for select to authenticated using (true);

-- Teste com o mesmo perfil do app (anon). Tudo o que ele grava é desfeito; se falhar, nada é instalado.
do $teste$
declare
  v_mat text;
  v_cli uuid := gen_random_uuid();
  v_id uuid;
  v_id2 uuid;
  v_chk jsonb;
  v_resp jsonb := '[
    {"pergunta_id":"t1","categoria":"c","pergunta":"p","gravidade":"Leve","peso":1,"resposta":"conforme",
     "observacao":null,"foto_r2_key":null,"resolvido":null,"itens":null,
     "atribuido_tipo":null,"atribuido_nome":null,"atribuido_matricula":null},
    {"pergunta_id":"t2","categoria":"c","pergunta":"p","gravidade":"Grave","peso":3,"resposta":"nao_conforme",
     "observacao":"o","foto_r2_key":"k","resolvido":true,"itens":[{"nome":"x","conforme":false}],
     "atribuido_tipo":"equipe","atribuido_nome":"n","atribuido_matricula":null}]';
  v_fotos jsonb := '[{"tipo":"local","r2_key":"a","sort_order":0},{"tipo":"local","r2_key":"b","sort_order":1}]';
begin
  select matricula into v_mat from public.employees where ativo order by matricula limit 1;
  v_chk := jsonb_build_object(
    'client_id', v_cli, 'matricula', v_mat, 'observador', 'TESTE', 'auditagem', 'GOMAN', 'data', now(),
    'base', 'BCB', 'equipe', 'TESTE', 'membros', '[]'::jsonb, 'resumo', '{"total":2}'::jsonb);
  begin
    set local role anon;
    v_id := public.registrar_checklist(v_chk, v_resp, v_fotos);
    v_id2 := public.registrar_checklist(v_chk, v_resp, v_fotos);
    if v_id is distinct from v_id2
       or (select count(*) from public.checklist_responses where submission_id = v_id) <> 2
       or (select count(*) from public.checklist_photos where submission_id = v_id) <> 2 then
      raise exception 'teste de registrar_checklist falhou';
    end if;
    insert into public.app_erros_envio (client_id, mensagem) values (v_cli, 'teste');
    raise exception 'DESFAZER_TESTE';
  exception when others then
    if sqlerrm <> 'DESFAZER_TESTE' then raise; end if;
  end;
end
$teste$;

select proname as funcao_instalada from pg_proc where proname = 'registrar_checklist';
