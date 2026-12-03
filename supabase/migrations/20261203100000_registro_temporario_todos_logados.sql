-- "Registro Temporário" (antes "Lixeira de Fotos"): qualquer usuário LOGADO no painel pode listar e baixar as fotos.
-- Continua fechado para a chave anônima (o app de campo não lista as fotos dos outros).
-- Devolver ao celular / recolher continua só para os administradores mestres (RLS de galeria_liberacoes).
create or replace function public.lixeira_galeria()
returns table (nome text, matricula text, foto_id text, tamanho bigint, enviada_em timestamptz)
language plpgsql
stable
security definer
set search_path = public, storage
as $$
begin
  if auth.uid() is null then
    raise exception 'Faça login para ver o registro temporário' using errcode = '42501';
  end if;
  return query
    select o.name::text,
           split_part(o.name, '/', 1)::text,
           regexp_replace(split_part(o.name, '/', 2), '\.jpg$', '')::text,
           coalesce((o.metadata ->> 'size')::bigint, 0),
           o.created_at
    from storage.objects o
    where o.bucket_id = 'galeria-fotos'
      and o.name like '%/%.jpg'
    order by o.name; -- ordem fixa: o painel busca em páginas de 1000 (limite do PostgREST)
end;
$$;

revoke all on function public.lixeira_galeria() from public, anon;
grant execute on function public.lixeira_galeria() to authenticated;
