import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const rows = await prisma.cliente.findMany({ orderBy: { id: "asc" } });
  return NextResponse.json(rows);
}

export async function POST(req: Request) {
  const body = await req.json();
  const id = String(body.id ?? "").trim();
  const nombre = String(body.nombre ?? "").trim();
  const cedula = String(body.cedula ?? "").trim();
  const limiteCredito = String(body.limiteCredito ?? "");
  const estado = String(body.estado ?? "Activo");
  if (!id || !nombre || !cedula) {
    return NextResponse.json({ error: "Complete los campos obligatorios." }, { status: 400 });
  }
  const dup = await prisma.cliente.findUnique({ where: { id } });
  if (dup) {
    return NextResponse.json({ error: "El identificador ya existe." }, { status: 409 });
  }
  const row = await prisma.cliente.create({
    data: { id, nombre, cedula, limiteCredito, estado },
  });
  return NextResponse.json(row, { status: 201 });
}
