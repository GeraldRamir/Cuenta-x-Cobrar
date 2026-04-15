"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Cliente = { id: string; nombre: string; estado: string };
type Transaccion = {
  id: string;
  tipoMovimiento: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fecha: string;
  clienteId: string;
  monto: string;
};
type Documento = { id: string; estado: string };
type Asiento = { estado: string };

export default function DashboardPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [transacciones, setTransacciones] = useState<Transaccion[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [asientos, setAsientos] = useState<Asiento[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [c, t, d, a] = await Promise.all([
          fetch("/api/clientes").then((r) => r.json()),
          fetch("/api/transacciones").then((r) => r.json()),
          fetch("/api/documentos").then((r) => r.json()),
          fetch("/api/asientos").then((r) => r.json()),
        ]);
        if (!cancelled) {
          setClientes(c);
          setTransacciones(t);
          setDocumentos(d);
          setAsientos(a);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const data = useMemo(() => {
    let totalDebitos = 0;
    let totalCreditos = 0;
    let balance = 0;
    transacciones.forEach((t) => {
      const monto = parseFloat(t.monto) || 0;
      if (t.tipoMovimiento === "DB") {
        totalDebitos += monto;
        balance += monto;
      } else if (t.tipoMovimiento === "CR") {
        totalCreditos += monto;
        balance -= monto;
      }
    });
    const activos = clientes.filter((c) => c.estado === "Activo").length;
    const docActivos = documentos.filter((d) => d.estado === "Activo").length;
    const asientosNuevos = asientos.filter((a) => a.estado === "Nuevo").length;
    const asientosAnulados = asientos.filter((a) => a.estado === "Anulado").length;
    const ultimasTransacciones = [...transacciones]
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, 10);

    return {
      totalDebitos,
      totalCreditos,
      balance,
      activos,
      docActivos,
      asientosNuevos,
      asientosAnulados,
      ultimasTransacciones,
    };
  }, [clientes, transacciones, documentos, asientos]);

  const fmt = (n: number) =>
    n.toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  if (loading) {
    return (
      <div className="p-4 text-muted">
        <i className="fas fa-spinner fa-spin me-2" />
        Cargando…
      </div>
    );
  }

  return (
    <div className="dashboard-section section-page">
      <div className="dashboard-cards">
        <div className="stat-card stat-card-primary">
          <div className="stat-card-icon">
            <i className="fas fa-users" />
          </div>
          <div className="stat-card-body">
            <span className="stat-card-label">Clientes</span>
            <span className="stat-card-value">{clientes.length}</span>
            <span className="text-muted" style={{ fontSize: "0.8rem" }}>
              {data.activos} activos
            </span>
          </div>
        </div>
        <div className="stat-card stat-card-secondary">
          <div className="stat-card-icon">
            <i className="fas fa-exchange-alt" />
          </div>
          <div className="stat-card-body">
            <span className="stat-card-label">Transacciones</span>
            <span className="stat-card-value">{transacciones.length}</span>
          </div>
        </div>
        <div className="stat-card stat-card-accent">
          <div className="stat-card-icon">
            <i className="fas fa-balance-scale" />
          </div>
          <div className="stat-card-body">
            <span className="stat-card-label">Balance total</span>
            <span className="stat-card-value stat-card-currency">RD$ {fmt(data.balance)}</span>
          </div>
        </div>
        <div className="stat-card stat-card-primary">
          <div className="stat-card-icon">
            <i className="fas fa-file-alt" />
          </div>
          <div className="stat-card-body">
            <span className="stat-card-label">Tipos de documento</span>
            <span className="stat-card-value">{documentos.length}</span>
            <span className="text-muted" style={{ fontSize: "0.8rem" }}>
              {data.docActivos} activos
            </span>
          </div>
        </div>
        <div className="stat-card stat-card-secondary">
          <div className="stat-card-icon">
            <i className="fas fa-book" />
          </div>
          <div className="stat-card-body">
            <span className="stat-card-label">Asientos</span>
            <span className="stat-card-value">{asientos.length}</span>
            <span className="text-muted" style={{ fontSize: "0.8rem" }}>
              {data.asientosNuevos} nuevos · {data.asientosAnulados} anulados
            </span>
          </div>
        </div>
      </div>

      <div className="summary-block">
        <h3 className="summary-block-title">Resumen de movimientos</h3>
        <div className="summary-row">
          <div className="summary-item">
            <span className="summary-item-label">Total débitos (DB):</span>
            <span className="summary-item-value positive">RD$ {fmt(data.totalDebitos)}</span>
          </div>
          <div className="summary-item">
            <span className="summary-item-label">Total créditos (CR):</span>
            <span className="summary-item-value negative">RD$ {fmt(data.totalCreditos)}</span>
          </div>
          <div className="summary-item">
            <span className="summary-item-label">Balance:</span>
            <span
              className={"summary-item-value " + (data.balance >= 0 ? "positive" : "negative")}
            >
              RD$ {fmt(data.balance)}
            </span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header flex-header">
          <h5 className="mb-0">Últimas transacciones</h5>
          <Link href="/transacciones" className="btn btn-sm btn-outline-primary">
            Ver todas
          </Link>
        </div>
        <div className="card-body p-0">
          {data.ultimasTransacciones.length === 0 ? (
            <div className="empty-state p-4">
              <i className="fas fa-exchange-alt" />
              <p>No hay transacciones registradas.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-compact mb-0">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Documento</th>
                    <th>Cliente</th>
                    <th className="text-end">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ultimasTransacciones.map((t) => {
                    const cli = clientes.find((c) => c.id === t.clienteId);
                    const nombreCliente = cli ? cli.nombre : t.clienteId;
                    const isDb = t.tipoMovimiento === "DB";
                    const signo = isDb ? "+" : "−";
                    return (
                      <tr key={t.id}>
                        <td>
                          <strong>{t.id}</strong>
                        </td>
                        <td>{t.fecha}</td>
                        <td>
                          <span className={"badge " + (isDb ? "bg-primary" : "bg-success")}>
                            {t.tipoMovimiento}
                          </span>
                        </td>
                        <td>
                          {t.tipoDocumento} {t.numeroDocumento}
                        </td>
                        <td>{nombreCliente}</td>
                        <td className="text-end">
                          {signo} RD$ {fmt(parseFloat(t.monto) || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="dashboard-welcome" style={{ marginTop: 24 }}>
        <div className="welcome-card">
          <i className="fas fa-info-circle welcome-icon" />
          <div>
            <h3>Sistema de Cuentas por Cobrar</h3>
            <p>
              Los datos se guardan en la base de datos (SQLite por defecto vía Prisma). La integración
              contable usa variables de entorno <code>CONTABILIDAD_API_URL</code> y opcionalmente{" "}
              <code>CONTABILIDAD_API_TOKEN</code> en el servidor Next. Configure valores por defecto en{" "}
              <strong>Integración</strong>. Ejecute <code>npm run dev</code> dentro de <code>web/</code>{" "}
              (puerto 3001).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
