import type { Transaccion } from "@prisma/client";
import { prisma } from "./prisma";
import { loadContabConfigPublic } from "./dbContabilidad";
import { resolveContabCfgForTransaccion } from "./contabilidadConfigServer";
import { eliminarAsientoContable, registrarDesdeTransaccion } from "./contabilidad-server";

export function transaccionToSyncPayload(t: Transaccion) {
  return {
    id: t.id,
    tipoMovimiento: t.tipoMovimiento,
    tipoDocumento: t.tipoDocumento,
    numeroDocumento: t.numeroDocumento,
    fecha: t.fecha,
    clienteId: t.clienteId,
    monto: t.monto,
    cuentaPrincipalCodigo: t.cuentaPrincipalCodigo,
    cuentaContraDebitoCodigo: t.cuentaContraDebitoCodigo,
    cuentaContraCreditoCodigo: t.cuentaContraCreditoCodigo,
    monedaId: t.monedaId,
    auxiliarId: t.auxiliarId,
  };
}

export async function tryDeleteRemoteAsiento(
  asientoContableId: number | null | undefined,
  enabled: boolean
) {
  if (!enabled || asientoContableId == null) return;
  try {
    await eliminarAsientoContable(asientoContableId);
  } catch {
    /* continuar como en el cliente Vite */
  }
}

export async function syncTransaccionToContabilidad(t: Transaccion) {
  const cfg = await loadContabConfigPublic();
  if (!cfg.enabled) {
    return prisma.transaccion.findUniqueOrThrow({ where: { id: t.id } });
  }

  const cliente = await prisma.cliente.findUnique({ where: { id: t.clienteId } });
  const nombre = cliente?.nombre ?? t.clienteId;
  const payload = transaccionToSyncPayload(t);
  const resolved = resolveContabCfgForTransaccion(payload, cfg);

  try {
    const aid = await registrarDesdeTransaccion(payload, nombre, resolved);
    return prisma.transaccion.update({
      where: { id: t.id },
      data: {
        asientoContableId: aid,
        contabilidadSyncAt: new Date(),
        contabilidadSyncError: null,
      },
    });
  } catch (ex) {
    const msg = ex instanceof Error ? ex.message : String(ex);
    return prisma.transaccion.update({
      where: { id: t.id },
      data: {
        asientoContableId: null,
        contabilidadSyncAt: null,
        contabilidadSyncError: msg,
      },
    });
  }
}
