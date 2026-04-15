import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const nombre = String(body.nombre ?? "").trim();
  const cedula = String(body.cedula ?? "").trim();
  const limiteCredito = String(body.limiteCredito ?? "");
  const estado = String(body.estado ?? "Activo");
  if (!nombre || !cedula) {
    return NextResponse.json({ error: "Complete los campos obligatorios." }, { status: 400 });
  }
  try {
    const row = await prisma.cliente.update({
      where: { id },
      data: { nombre, cedula, limiteCredito, estado },
    });
    return NextResponse.json(row);
  } catch {
    return NextResponse.json({ error: "Cliente no encontrado." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    await prisma.cliente.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "No se puede eliminar: puede tener transacciones o asientos asociados." },
      { status: 409 }
    );
  }
}
