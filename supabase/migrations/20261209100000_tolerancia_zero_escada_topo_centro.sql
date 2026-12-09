-- A pergunta do app passou a ser "Fez a amarração correta da escada no topo e centro?" (antes: "no centro e topo?").
-- O painel casa a Tolerância Zero pelo texto da pergunta, então a chave nova precisa estar na lista.
-- A chave antiga continua ativa: os checklists já enviados trazem o texto antigo.
insert into public.tolerancia_zero_perguntas (chave, pergunta, categoria) values
  ('fezaamarracaocorretadaescadanotopoecentro', 'Fez a amarração correta da escada no topo e centro?', 'Trabalho em Altura')
on conflict (chave) do update set pergunta = excluded.pergunta, categoria = excluded.categoria, ativo = true, updated_at = now();

select chave, pergunta, ativo from public.tolerancia_zero_perguntas where chave like 'fezaamarracao%' order by chave;
