import { prisma } from "./prisma";
import { configRowToPublic, type ContabCfgPublic } from "./contabilidadConfigServer";

export async function loadContabConfigPublic(): Promise<ContabCfgPublic> {
  let row = await prisma.contabilidadConfig.findUnique({ where: { id: 1 } });
  if (!row) {
    row = await prisma.contabilidadConfig.create({ data: { id: 1 } });
  }
  return configRowToPublic(row);
}
