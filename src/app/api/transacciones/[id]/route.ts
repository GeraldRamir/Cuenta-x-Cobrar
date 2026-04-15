import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadContabConfigPublic } from "@/lib/dbContabilidad";
import { eliminarAsientoContable } from "@/lib/contabilidad-server";
import { syncTransaccionToContabilidad, tryDeleteRemoteAsiento } from "@/lib/syncTransaccion";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const tipoMovimiento = String(body.tipoMovimiento ?? "");
  const tipoDocumento = String(body.tipoDocumento ?? "").trim();
  const numeroDocumento = String(body.numeroDocumento ?? "").trim();
  const fecha = String(body.fecha ?? "");
  const clienteId = String(body.clienteId ?? "");
  const monto = String(body.monto ?? "");
  const cuentaPrincipalCodigo = String(body.cuentaPrincipalCodigo ?? "").trim();
  const cuentaContraDebitoCodigo = String(body.cuentaContraDebitoCodigo ?? "").trim();
  const cuentaContraCreditoCodigo = String(body.cuentaContraCreditoCodigo ?? "").trim();
  const monedaId = String(body.monedaId ?? "1");
  const auxiliarId = String(body.auxiliarId ?? "5");

  if (!["DB", "CR"].includes(tipoMovimiento)) {
    return NextResponse.json({ error: "Tipo de movimiento inválido." }, { status: 400 });
  }
  if (parseFloat(monto) <= 0) {
    return NextResponse.json({ error: "El monto debe ser mayor que cero." }, { status: 400 });
  }

  const existing = await prisma.transaccion.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "No encontrada." }, { status: 404 });
  }

  const cli = await prisma.cliente.findUnique({ where: { id: clienteId } });
  if (!cli) {
    return NextResponse.json({ error: "Cliente no existe." }, { status: 400 });
  }

  const cfg = await loadContabConfigPublic();
  await tryDeleteRemoteAsiento(existing.asientoContableId, cfg.enabled);

  const updated = await prisma.transaccion.update({
    where: { id },
    data: {
      tipoMovimiento,
      tipoDocumento,
      numeroDocumento,
      fecha,
      clienteId,
      monto,
      cuentaPrincipalCodigo,
      cuentaContraDebitoCodigo,
      cuentaContraCreditoCodigo,
      monedaId,
      auxiliarId,
      asientoContableId: null,
      contabilidadSyncAt: null,
      contabilidadSyncError: null,
    },
  });

  const finalRow = await syncTransaccionToContabilidad(updated);
  return NextResponse.json(finalRow);
}

export async function DELETE(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1";

  const row = await prisma.transaccion.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ error: "No encontrada." }, { status: 404 });
  }

  const cfg = await loadContabConfigPublic();
  if (cfg.enabled && row.asientoContableId && !force) {
    try {
      await eliminarAsientoContable(row.asientoContableId);
    } catch (ex) {
      const msg = ex instanceof Error ? ex.message : String(ex);
      return NextResponse.json(
        { error: "REMOTE_DELETE_FAILED", message: msg },
        { status: 409 }
      );
    }
  }

  await prisma.transaccion.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
