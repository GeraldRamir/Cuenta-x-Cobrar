import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = await req.json();
  const descripcion = String(body.descripcion ?? "").trim();
  const cuentaContable = String(body.cuentaContable ?? "").trim();
  const estado = String(body.estado ?? "Activo");
  try {
    const row = await prisma.documentoTipo.update({
      where: { id },
      data: { descripcion, cuentaContable, estado },
    });
    return NextResponse.json(row);
  } catch {
    return NextResponse.json({ error: "No encontrado." }, { status: 404 });
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  try {
    await prisma.documentoTipo.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "No se pudo eliminar." }, { status: 409 });
  }
}
