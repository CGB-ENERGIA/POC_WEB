-- Contagens das respostas por checklist e categoria, calculadas no banco.
-- Substitui baixar todas as respostas (≈53 por checklist, quase todas "conforme") só para contá-las no navegador.
-- Cada elemento de "cats": [categoria, linhas, conformes, itens_conf, itens_nc]
--   linhas/conformes: contagem por resposta (Dashboard)
--   itens_conf/itens_nc: mesma regra de contagemItens() no painel — Regras de Ouro (goman-012, gstc-021) item a item;
--   sem detalhe de itens: conforme = 6/0, não conforme = 5/1; demais perguntas: 1/0 ou 0/1.
-- p_pergunta (opcional): conta só as respostas daquela pergunta (texto), para o filtro por pergunta.
create or replace function public.resp_contagens(p_ids uuid[], p_pergunta text default null)
returns table (submission_id uuid, cats jsonb)
language sql
stable
set search_path = public
as $$
  select t.submission_id,
         jsonb_agg(jsonb_build_array(t.categoria, t.linhas, t.conformes, t.itens_conf, t.itens_nc)) as cats
  from (
    select r.submission_id,
           r.categoria,
           count(*)::int                                                  as linhas,
           count(*) filter (where r.resposta = 'conforme')::int           as conformes,
           sum(c.conf)::int                                               as itens_conf,
           sum(c.nc)::int                                                 as itens_nc
    from public.checklist_responses r
    cross join lateral (
      select r.pergunta_id in ('goman-012', 'gstc-021') as multi,
             case when jsonb_typeof(r.itens) = 'array' then jsonb_array_length(r.itens) else 0 end as n_itens,
             coalesce(r.resposta = 'conforme', false) as ok
    ) b
    cross join lateral (
      select case
               when b.multi and b.n_itens > 0 then
                 (select count(*) from jsonb_array_elements(r.itens) e where e -> 'conforme' = 'true'::jsonb)::int
               when b.multi then case when b.ok then 6 else 5 end
               else b.ok::int
             end as conf
    ) a
    cross join lateral (
      select case
               when b.multi and b.n_itens > 0 then b.n_itens - a.conf
               when b.multi then case when b.ok then 0 else 1 end
               else (not b.ok)::int
             end as nc,
             a.conf
    ) c
    where r.submission_id = any (p_ids)
      and (p_pergunta is null or r.pergunta = p_pergunta)
    group by r.submission_id, r.categoria
  ) t
  group by t.submission_id;
$$;

grant execute on function public.resp_contagens(uuid[], text) to anon, authenticated;
