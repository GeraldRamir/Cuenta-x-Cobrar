import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncTransaccionToContabilidad } from "@/lib/syncTransaccion";

export async function GET() {
  const rows = await prisma.transaccion.findMany({ orderBy: { fecha: "desc" } });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  const id = String(body.id ?? "").trim();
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

  if (!id || !["DB", "CR"].includes(tipoMovimiento)) {
    return NextResponse.json({ error: "Datos inválidos." }, { status: 400 });
  }
  if (parseFloat(monto) <= 0) {
    return NextResponse.json({ error: "El monto debe ser mayor que cero." }, { status: 400 });
  }

  const existe = await prisma.transaccion.findUnique({ where: { id } });
  if (existe) {
    return NextResponse.json({ error: "El identificador de transacción ya existe." }, { status: 409 });
  }

  const cli = await prisma.cliente.findUnique({ where: { id: clienteId } });
  if (!cli) {
    return NextResponse.json({ error: "Cliente no existe." }, { status: 400 });
  }

  const created = await prisma.transaccion.create({
    data: {
      id,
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
    },
  });

  const finalRow = await syncTransaccionToContabilidad(created);
  return NextResponse.json(finalRow, { status: 201 });
}
