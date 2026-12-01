-- Os observadores das equipes coordenadas por Jackson (SPOT BDC) e Marcos (SPOT STI) são todos SPOT.
-- Vários estavam cadastrados como GOMAN em employees; passam a SPOT, com o gerente Leom. Idempotente.
UPDATE public.employees
   SET gerencia = 'SPOT', gerente = 'Leom', updated_at = now()
 WHERE lower(btrim(coordenador)) IN ('jackson', 'marcos')
   AND (upper(btrim(gerencia)) IS DISTINCT FROM 'SPOT' OR gerente IS DISTINCT FROM 'Leom');
