-- Kleyton assume a coordenacao da GOMAN de ITM e dos observadores de ITM (antes Luis C.).
UPDATE public.pwa_equipes SET coordenador = 'Kleyton', updated_at = now()
 WHERE prefixo ILIKE 'MA-ITM-%' AND upper(gerencia) = 'GOMAN' AND coordenador = 'Luis C.';

UPDATE public.equipes_coordenacao_historico SET coordenador = 'Kleyton', updated_at = now()
 WHERE prefixo ILIKE 'MA-ITM-%' AND upper(gerencia) = 'GOMAN' AND coordenador = 'Luis C.';

UPDATE public.employees SET coordenador = 'Kleyton', updated_at = now()
 WHERE base ILIKE 'ITM' AND coordenador = 'Luis C.';
