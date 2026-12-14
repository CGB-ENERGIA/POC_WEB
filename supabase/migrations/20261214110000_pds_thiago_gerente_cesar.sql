-- Observadores de GOMAN e GSTC da base PDS sob o Thiago F. que ficaram sem gerente passam a ter o gerente Cesar.
-- Sem isso eles somem quando o painel é filtrado por gerente. Idempotente.
update public.employees set gerente = 'Cesar', updated_at = now()
 where upper(btrim(base)) = 'PDS' and upper(btrim(gerencia)) in ('GOMAN', 'GSTC')
   and coordenador = 'Thiago F.' and coalesce(btrim(gerente), '') = '';
