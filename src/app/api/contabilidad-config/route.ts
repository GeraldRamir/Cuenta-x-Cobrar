import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { configRowToPublic } from "@/lib/contabilidadConfigServer";

export async function GET() {
  let row = await prisma.contabilidadConfig.findUnique({ where: { id: 1 } });
  if (!row) {
    row = await prisma.contabilidadConfig.create({ data: { id: 1 } });
  }
  return NextResponse.json(configRowToPublic(row));
}

export async function PATCH(req: Request) {
  const body = await req.json();
  const data: Prisma.ContabilidadConfigUpdateInput = {};

  if (typeof body.enabled === "boolean") data.enabled = body.enabled;
  if (body.auxiliarId != null) data.auxiliarId = Number(body.auxiliarId) || 5;
  if (body.monedaId != null) data.monedaId = Number(body.monedaId) || 1;
  if (body.tasaCambio != null) data.tasaCambio = Number(body.tasaCambio) || 1;
  if (typeof body.cuentaCxCCodigo === "string") data.cuentaCxCCodigo = body.cuentaCxCCodigo.trim();
  if (typeof body.cuentaContraDebitoCodigo === "string")
    data.cuentaContraDebitoCodigo = body.cuentaContraDebitoCodigo.trim();
  if (typeof body.cuentaContraCreditoCodigo === "string")
    data.cuentaContraCreditoCodigo = body.cuentaContraCreditoCodigo.trim();
  if (typeof body.cuentaContraAsientoDbCodigo === "string")
    data.cuentaContraAsientoDbCodigo = body.cuentaContraAsientoDbCodigo.trim();
  if (typeof body.cuentaContraAsientoCrCodigo === "string")
    data.cuentaContraAsientoCrCodigo = body.cuentaContraAsientoCrCodigo.trim();

  let row = await prisma.contabilidadConfig.findUnique({ where: { id: 1 } });
  if (!row) {
    row = await prisma.contabilidadConfig.create({ data: { id: 1 } });
  }
  if (Object.keys(data).length > 0) {
    row = await prisma.contabilidadConfig.update({ where: { id: 1 }, data });
  }
  return NextResponse.json(configRowToPublic(row));
}
