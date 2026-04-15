-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "cedula" TEXT NOT NULL,
    "limiteCredito" TEXT NOT NULL,
    "estado" TEXT NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentoTipo" (
    "id" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "cuentaContable" TEXT NOT NULL,
    "estado" TEXT NOT NULL,

    CONSTRAINT "DocumentoTipo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Transaccion" (
    "id" TEXT NOT NULL,
    "tipoMovimiento" TEXT NOT NULL,
    "tipoDocumento" TEXT NOT NULL,
    "numeroDocumento" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "monto" TEXT NOT NULL,
    "cuentaPrincipalCodigo" TEXT NOT NULL,
    "cuentaContraDebitoCodigo" TEXT NOT NULL,
    "cuentaContraCreditoCodigo" TEXT NOT NULL,
    "monedaId" TEXT NOT NULL,
    "auxiliarId" TEXT NOT NULL,
    "asientoContableId" INTEGER,
    "contabilidadSyncAt" TIMESTAMP(3),
    "contabilidadSyncError" TEXT,

    CONSTRAINT "Transaccion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AsientoLocal" (
    "id" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "cuentaContable" TEXT NOT NULL,
    "tipoMovimiento" TEXT NOT NULL,
    "monto" TEXT NOT NULL,
    "fecha" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "asientoContableId" INTEGER,
    "contabilidadSyncAt" TIMESTAMP(3),
    "contabilidadSyncError" TEXT,

    CONSTRAINT "AsientoLocal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContabilidadConfig" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "auxiliarId" INTEGER NOT NULL DEFAULT 5,
    "monedaId" INTEGER NOT NULL DEFAULT 1,
    "tasaCambio" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "cuentaCxCCodigo" TEXT NOT NULL DEFAULT '1102-01',
    "cuentaContraDebitoCodigo" TEXT NOT NULL DEFAULT '2101-02',
    "cuentaContraCreditoCodigo" TEXT NOT NULL DEFAULT '1101-01',
    "cuentaContraAsientoDbCodigo" TEXT NOT NULL DEFAULT '2101-02',
    "cuentaContraAsientoCrCodigo" TEXT NOT NULL DEFAULT '1101-01',

    CONSTRAINT "ContabilidadConfig_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Transaccion" ADD CONSTRAINT "Transaccion_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AsientoLocal" ADD CONSTRAINT "AsientoLocal_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
