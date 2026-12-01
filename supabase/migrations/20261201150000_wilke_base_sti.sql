-- Wilke (12530) é da base STI (SPOT, coordenador Jackson); estava cadastrado na base BCB. Idempotente.
UPDATE public.employees
   SET base = 'STI', gerencia = 'SPOT', coordenador = 'Jackson', gerente = 'Leom', updated_at = now()
 WHERE matricula = '12530';
