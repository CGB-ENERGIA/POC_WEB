-- Leom passa a ser o gerente de todas as equipes da gerência SPOT (antes Cesar nas equipes BDC e Jamerson nas STI).
-- A coordenação (Jackson = BDC, Marcos = STI) não muda. Idempotente.

-- 1) Equipes SPOT
UPDATE public.pwa_equipes
   SET gerente = 'Leom', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT'
   AND gerente IS DISTINCT FROM 'Leom';

-- 2) Observadores/colaboradores SPOT (alimenta os filtros de Gerente e os relatórios)
UPDATE public.employees
   SET gerente = 'Leom', updated_at = now()
 WHERE upper(btrim(gerencia)) = 'SPOT'
   AND gerente IS DISTINCT FROM 'Leom';
