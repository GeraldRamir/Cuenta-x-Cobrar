import type { ContabilidadConfig } from "@prisma/client";

export type ContabCfgPublic = {
  enabled: boolean;
  auxiliarId: number;
  monedaId: number;
  tasaCambio: number;
  cuentaCxCCodigo: string;
  cuentaContraDebitoCodigo: string;
  cuentaContraCreditoCodigo: string;
  cuentaContraAsientoDbCodigo: string;
  cuentaContraAsientoCrCodigo: string;
};

export function configRowToPublic(row: ContabilidadConfig): ContabCfgPublic {
  return {
    enabled: row.enabled,
    auxiliarId: row.auxiliarId,
    monedaId: row.monedaId,
    tasaCambio: row.tasaCambio,
    cuentaCxCCodigo: row.cuentaCxCCodigo,
    cuentaContraDebitoCodigo: row.cuentaContraDebitoCodigo,
    cuentaContraCreditoCodigo: row.cuentaContraCreditoCodigo,
    cuentaContraAsientoDbCodigo: row.cuentaContraAsientoDbCodigo,
    cuentaContraAsientoCrCodigo: row.cuentaContraAsientoCrCodigo,
  };
}

/** Combina config en BD con campos guardados en la transacción (misma lógica que el cliente). */
export function resolveContabCfgForTransaccion(
  t: {
    cuentaPrincipalCodigo?: string | null;
    cuentaCxCCodigo?: string | null;
    cuentaContraDebitoCodigo?: string | null;
    cuentaContraCreditoCodigo?: string | null;
    monedaId?: string | null;
    auxiliarId?: string | null;
  },
  d: ContabCfgPublic
): ContabCfgPublic & { tasaCambio: number } {
  const num = (v: unknown, fallback: number) => {
    if (v === undefined || v === null || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  const cod = (v: unknown, fallback: string) => {
    const s = String(v ?? "").trim();
    return s || String(fallback ?? "").trim();
  };
  return {
    ...d,
    cuentaCxCCodigo: cod(t.cuentaPrincipalCodigo ?? t.cuentaCxCCodigo, d.cuentaCxCCodigo),
    cuentaContraDebitoCodigo: cod(t.cuentaContraDebitoCodigo, d.cuentaContraDebitoCodigo),
    cuentaContraCreditoCodigo: cod(t.cuentaContraCreditoCodigo, d.cuentaContraCreditoCodigo),
    monedaId: num(t.monedaId, d.monedaId),
    auxiliarId: num(t.auxiliarId, d.auxiliarId),
    tasaCambio: Number(d.tasaCambio) || 1,
  };
}

export function contabFormDefaultsFromConfig(d: ContabCfgPublic) {
  return {
    cuentaPrincipalCodigo: d.cuentaCxCCodigo,
    cuentaContraDebitoCodigo: d.cuentaContraDebitoCodigo,
    cuentaContraCreditoCodigo: d.cuentaContraCreditoCodigo,
    monedaId: String(d.monedaId),
    auxiliarId: String(d.auxiliarId),
  };
}
