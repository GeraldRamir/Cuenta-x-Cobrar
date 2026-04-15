export type FiltrosConsulta = {
  clienteId?: string;
  tipoMov?: string;
  tipoDoc?: string;
  fechaDesde?: string;
  fechaHasta?: string;
  montoMin?: string;
  montoMax?: string;
};

export type TransaccionLike = {
  clienteId: string;
  tipoMovimiento: string;
  tipoDocumento?: string;
  fecha: string;
  monto: string;
};

export function filtrarTransacciones<T extends TransaccionLike>(
  transacciones: T[],
  f: FiltrosConsulta
): T[] {
  const tipoDoc = (f.tipoDoc || "").trim().toUpperCase();
  const montoMin = parseFloat(f.montoMin || "") || 0;
  const montoMax = parseFloat(f.montoMax || "") || 0;

  return transacciones.filter((t) => {
    if (f.clienteId && t.clienteId !== f.clienteId) return false;
    if (f.tipoMov && t.tipoMovimiento !== f.tipoMov) return false;
    if (tipoDoc && !(t.tipoDocumento || "").toUpperCase().includes(tipoDoc)) return false;
    if (f.fechaDesde && t.fecha < f.fechaDesde) return false;
    if (f.fechaHasta && t.fecha > f.fechaHasta) return false;
    const monto = parseFloat(t.monto) || 0;
    if (montoMin > 0 && monto < montoMin) return false;
    if (montoMax > 0 && monto > montoMax) return false;
    return true;
  });
}

export function generarAntiguedadSaldos<T extends TransaccionLike>(
  transacciones: T[],
  clientes: { id: string; nombre: string }[]
) {
  const hoy = new Date();
  const mapa: Record<
    string,
    {
      clienteId: string;
      cliente: string;
      bucket0_30: number;
      bucket31_60: number;
      bucket61_90: number;
      bucket91mas: number;
      total: number;
    }
  > = {};

  transacciones.forEach((t) => {
    const cliente = clientes.find((c) => c.id === t.clienteId);
    const nombreCliente = cliente ? cliente.nombre : t.clienteId;
    const montoBase = parseFloat(t.monto) || 0;
    const monto = t.tipoMovimiento === "CR" ? -montoBase : montoBase;
    const fechaTx = new Date(t.fecha + "T00:00:00");
    const dias = Math.floor((hoy.getTime() - fechaTx.getTime()) / (1000 * 60 * 60 * 24));

    if (!mapa[t.clienteId]) {
      mapa[t.clienteId] = {
        clienteId: t.clienteId,
        cliente: nombreCliente,
        bucket0_30: 0,
        bucket31_60: 0,
        bucket61_90: 0,
        bucket91mas: 0,
        total: 0,
      };
    }

    if (dias <= 30) mapa[t.clienteId].bucket0_30 += monto;
    else if (dias <= 60) mapa[t.clienteId].bucket31_60 += monto;
    else if (dias <= 90) mapa[t.clienteId].bucket61_90 += monto;
    else mapa[t.clienteId].bucket91mas += monto;

    mapa[t.clienteId].total += monto;
  });

  return Object.values(mapa);
}

export function generarMovimientosPorPeriodo<T extends TransaccionLike>(transacciones: T[]) {
  const mapa: Record<
    string,
    { periodo: string; cantidad: number; debitos: number; creditos: number; neto: number }
  > = {};
  transacciones.forEach((t) => {
    const periodo = (t.fecha || "").slice(0, 7);
    if (!periodo) return;
    if (!mapa[periodo]) {
      mapa[periodo] = { periodo, cantidad: 0, debitos: 0, creditos: 0, neto: 0 };
    }
    const monto = parseFloat(t.monto) || 0;
    mapa[periodo].cantidad += 1;
    if (t.tipoMovimiento === "DB") mapa[periodo].debitos += monto;
    else if (t.tipoMovimiento === "CR") mapa[periodo].creditos += monto;
    mapa[periodo].neto = mapa[periodo].debitos - mapa[periodo].creditos;
  });
  return Object.values(mapa).sort((a, b) => a.periodo.localeCompare(b.periodo));
}

export function balancePorCliente<T extends TransaccionLike>(
  clientes: { id: string; nombre: string }[],
  transacciones: T[]
) {
  return clientes.map((c) => {
    let balance = 0;
    transacciones
      .filter((t) => t.clienteId === c.id)
      .forEach((t) => {
        const monto = parseFloat(t.monto) || 0;
        if (t.tipoMovimiento === "DB") balance += monto;
        else balance -= monto;
      });
    return { id: c.id, nombre: c.nombre, balance };
  });
}
