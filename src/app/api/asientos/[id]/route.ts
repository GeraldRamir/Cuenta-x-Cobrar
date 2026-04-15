import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loadContabConfigPublic } from "@/lib/dbContabilidad";
import { eliminarAsientoContable } from "@/lib/contabilidad-server";
import { syncAsientoLocalToContabilidad, tryDeleteRemoteAsiento } from "@/lib/syncAsientoLocal";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const descripcion = String(body.descripcion ?? "").trim();
  const clienteId = String(body.clienteId ?? "");
  const cuentaContable = String(body.cuentaContable ?? "").trim();
  const tipoMovimiento = String(body.tipoMovimiento ?? "DB");
  const monto = String(body.monto ?? "");
  const fecha = String(body.fecha ?? "");
  const estado = String(body.estado ?? "Nuevo");

  const existing = await prisma.asientoLocal.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }

  const cli = await prisma.cliente.findUnique({ where: { id: clienteId } });
  if (!cli) {
    return NextResponse.json({ error: "Cliente no existe." }, { status: 400 });
  }

  const cfg = await loadContabConfigPublic();
  await tryDeleteRemoteAsiento(existing.asientoContableId, cfg.enabled);

  const updated = await prisma.asientoLocal.update({
    where: { id },
    data: {
      descripcion,
      clienteId,
      cuentaContable,
      tipoMovimiento,
      monto,
      fecha,
      estado,
      asientoContableId: null,
      contabilidadSyncAt: null,
      contabilidadSyncError: null,
    },
  });

  const finalRow = await syncAsientoLocalToContabilidad(updated);
  return NextResponse.json(finalRow);
}

/** Anular: marca estado y elimina asiento remoto si aplica. */
export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const action = String((body as { action?: string }).action ?? "");

  if (action !== "anular") {
    return NextResponse.json({ error: "Acción no soportada." }, { status: 400 });
  }

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1";

  const row = await prisma.asientoLocal.findUnique({ where: { id } });
  if (!row) {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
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

  const updated = await prisma.asientoLocal.update({
    where: { id },
    data: {
      estado: "Anulado",
      asientoContableId: null,
      contabilidadSyncAt: null,
      contabilidadSyncError: null,
    },
  });
  return NextResponse.json(updated);
}
