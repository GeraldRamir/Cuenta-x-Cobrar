import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncAsientoLocalToContabilidad } from "@/lib/syncAsientoLocal";

export async function GET() {
  const rows = await prisma.asientoLocal.findMany({ orderBy: { fecha: "desc" } });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  const id =
    body.id != null && String(body.id).trim() !== ""
      ? String(body.id).trim()
      : String(Date.now());
  const descripcion = String(body.descripcion ?? "").trim();
  const clienteId = String(body.clienteId ?? "");
  const cuentaContable = String(body.cuentaContable ?? "").trim();
  const tipoMovimiento = String(body.tipoMovimiento ?? "DB");
  const monto = String(body.monto ?? "");
  const fecha = String(body.fecha ?? "");
  const estado = String(body.estado ?? "Nuevo");

  if (!descripcion || !clienteId || !cuentaContable || !fecha) {
    return NextResponse.json({ error: "Complete los campos obligatorios." }, { status: 400 });
  }
  if (parseFloat(monto) <= 0) {
    return NextResponse.json({ error: "Monto inválido." }, { status: 400 });
  }

  const dup = await prisma.asientoLocal.findUnique({ where: { id } });
  if (dup) {
    return NextResponse.json({ error: "El id ya existe." }, { status: 409 });
  }

  const cli = await prisma.cliente.findUnique({ where: { id: clienteId } });
  if (!cli) {
    return NextResponse.json({ error: "Cliente no existe." }, { status: 400 });
  }

  const created = await prisma.asientoLocal.create({
    data: {
      id,
      descripcion,
      clienteId,
      cuentaContable,
      tipoMovimiento,
      monto,
      fecha,
      estado,
    },
  });

  const finalRow = await syncAsientoLocalToContabilidad(created);
  return NextResponse.json(finalRow, { status: 201 });
}
