import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const rows = await prisma.documentoTipo.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  const id = String(body.id ?? "").trim();
  const descripcion = String(body.descripcion ?? "").trim();
  const cuentaContable = String(body.cuentaContable ?? "").trim();
  const estado = String(body.estado ?? "Activo");
  if (!id || !descripcion || !cuentaContable) {
    return NextResponse.json({ error: "Datos incompletos." }, { status: 400 });
  }
  const dup = await prisma.documentoTipo.findUnique({ where: { id } });
  if (dup) {
    return NextResponse.json({ error: "Identificador duplicado." }, { status: 409 });
  }
  const row = await prisma.documentoTipo.create({
    data: { id, descripcion, cuentaContable, estado },
  });
  return NextResponse.json(row, { status: 201 });
}
