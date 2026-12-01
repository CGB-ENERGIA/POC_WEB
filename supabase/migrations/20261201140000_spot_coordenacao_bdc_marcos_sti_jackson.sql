-- Coordenação do SPOT: BDC = Marcos e STI = Jackson (corrige a regra anterior, que estava invertida).
-- Mexe só no cadastro atual (equipes e observadores); o histórico de coordenação por período não é alterado.
-- Os próprios coordenadores (Jackson 15565 e Marcos F. 15455) ficam como estão. Idempotente.

UPDATE public.pwa_equipes SET coordenador = 'Marcos', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT' AND prefixo ILIKE 'MA-BDC-%' AND coordenador IS DISTINCT FROM 'Marcos';

UPDATE public.pwa_equipes SET coordenador = 'Jackson', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT' AND prefixo ILIKE 'MA-STI-%' AND coordenador IS DISTINCT FROM 'Jackson';

UPDATE public.employees SET coordenador = 'Marcos', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT' AND upper(btrim(base)) = 'BDC'
   AND matricula NOT IN ('15565', '15455') AND coordenador IS DISTINCT FROM 'Marcos';

UPDATE public.employees SET coordenador = 'Jackson', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT' AND upper(btrim(base)) = 'STI'
   AND matricula NOT IN ('15565', '15455') AND coordenador IS DISTINCT FROM 'Jackson';
