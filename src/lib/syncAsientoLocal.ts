import type { AsientoLocal } from "@prisma/client";
import { prisma } from "./prisma";
import { loadContabConfigPublic } from "./dbContabilidad";
import { eliminarAsientoContable, registrarDesdeAsientoLocal } from "./contabilidad-server";

export function asientoToSyncPayload(a: AsientoLocal) {
  return {
    descripcion: a.descripcion,
    clienteId: a.clienteId,
    cuentaContable: a.cuentaContable,
    tipoMovimiento: a.tipoMovimiento,
    monto: a.monto,
    fecha: a.fecha,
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
    /* continuar */
  }
}

export async function syncAsientoLocalToContabilidad(a: AsientoLocal) {
  const cfg = await loadContabConfigPublic();
  if (!cfg.enabled) {
    return prisma.asientoLocal.findUniqueOrThrow({ where: { id: a.id } });
  }

  const cliente = await prisma.cliente.findUnique({ where: { id: a.clienteId } });
  const nombre = cliente?.nombre ?? a.clienteId;
  const payload = asientoToSyncPayload(a);

  try {
    const aid = await registrarDesdeAsientoLocal(payload, nombre, cfg);
    return prisma.asientoLocal.update({
      where: { id: a.id },
      data: {
        asientoContableId: aid,
        contabilidadSyncAt: new Date(),
        contabilidadSyncError: null,
      },
    });
  } catch (ex) {
    const msg = ex instanceof Error ? ex.message : String(ex);
    return prisma.asientoLocal.update({
      where: { id: a.id },
      data: {
        asientoContableId: null,
        contabilidadSyncAt: null,
        contabilidadSyncError: msg,
      },
    });
  }
}
