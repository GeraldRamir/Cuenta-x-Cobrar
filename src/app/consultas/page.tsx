"use client";

import {
  balancePorCliente,
  filtrarTransacciones,
  generarAntiguedadSaldos,
  generarMovimientosPorPeriodo,
} from "@/lib/consultasLogic";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

type Cliente = { id: string; nombre: string };
type Transaccion = {
  id: string;
  tipoMovimiento: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fecha: string;
  clienteId: string;
  monto: string;
};

function fmt(n: number | string) {
  return (parseFloat(String(n)) || 0).toLocaleString("es-DO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function ConsultasPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [transacciones, setTransacciones] = useState<Transaccion[]>([]);
  const [loading, setLoading] = useState(true);
  const [tipoReporte, setTipoReporte] = useState("detalle");
  const [filtros, setFiltros] = useState({
    clienteId: "",
    tipoMov: "",
    tipoDoc: "",
    fechaDesde: "",
    fechaHasta: "",
    montoMin: "",
    montoMax: "",
  });
  const [resultados, setResultados] = useState<unknown[]>([]);
  const [ultimoTipo, setUltimoTipo] = useState("detalle");
  const [resumen, setResumen] = useState<null | { n: number; db: number; cr: number; bal: number }>(
    null
  );

  useEffect(() => {
    (async () => {
      const [c, t] = await Promise.all([
        fetch("/api/clientes").then((r) => r.json()),
        fetch("/api/transacciones").then((r) => r.json()),
      ]);
      setClientes(c);
      setTransacciones(t);
      setLoading(false);
    })();
  }, []);

  const balances = useMemo(
    () => balancePorCliente(clientes, transacciones),
    [clientes, transacciones]
  );

  function buscar() {
    const base = filtrarTransacciones(transacciones, filtros);
    setUltimoTipo(tipoReporte);

    if (tipoReporte === "detalle") {
      setResultados(base);
      let db = 0;
      let cr = 0;
      base.forEach((t) => {
        const m = parseFloat(t.monto) || 0;
        if (t.tipoMovimiento === "DB") db += m;
        if (t.tipoMovimiento === "CR") cr += m;
      });
      setResumen({ n: base.length, db, cr, bal: db - cr });
      return;
    }

    if (tipoReporte === "antiguedad") {
      const r = generarAntiguedadSaldos(base, clientes);
      setResultados(r);
      let total = 0;
      r.forEach((x) => {
        total += parseFloat(String(x.total)) || 0;
      });
      setResumen({ n: r.length, db: total, cr: 0, bal: total });
      return;
    }

    const r = generarMovimientosPorPeriodo(base);
    setResultados(r);
    let db = 0;
    let cr = 0;
    r.forEach((x) => {
      db += parseFloat(String(x.debitos)) || 0;
      cr += parseFloat(String(x.creditos)) || 0;
    });
    setResumen({ n: r.length, db, cr, bal: db - cr });
  }

  function limpiar() {
    setFiltros({
      clienteId: "",
      tipoMov: "",
      tipoDoc: "",
      fechaDesde: "",
      fechaHasta: "",
      montoMin: "",
      montoMax: "",
    });
  }

  function exportarPDF() {
    if (resultados.length === 0) {
      toast.error("Realice una búsqueda primero.");
      return;
    }

    const doc = new jsPDF({
      orientation: "landscape",
      unit: "pt",
      format: "a4",
    });

    const titulos: Record<string, string> = {
      detalle: "Transacciones por cliente / fecha",
      antiguedad: "Antigüedad de saldos",
      periodo: "Movimientos por período",
    };
    const titulo = titulos[ultimoTipo] || "Consulta";
    const fechaReporte = new Date().toLocaleDateString("es-DO", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("Cuentas por Cobrar", 40, 40);
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(titulo, 40, 60);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text("Generado: " + fechaReporte, 40, 76);
    doc.setTextColor(0);

    let head: string[][] = [];
    let body: (string | number)[][] = [];

    if (ultimoTipo === "detalle") {
      head = [["ID", "Mov.", "Tipo Doc.", "No. Doc.", "Fecha", "Cliente", "Monto"]];
      body = (resultados as Transaccion[]).map((t) => {
        const cli = clientes.find((c) => c.id === t.clienteId);
        return [
          t.id,
          t.tipoMovimiento,
          t.tipoDocumento,
          t.numeroDocumento,
          t.fecha,
          cli ? cli.nombre : t.clienteId,
          fmt(t.monto),
        ];
      });
    } else if (ultimoTipo === "antiguedad") {
      head = [["Cliente", "0-30", "31-60", "61-90", "91+", "Total"]];
      body = (
        resultados as {
          cliente: string;
          bucket0_30: number;
          bucket31_60: number;
          bucket61_90: number;
          bucket91mas: number;
          total: number;
        }[]
      ).map((r) => [
        r.cliente,
        fmt(r.bucket0_30),
        fmt(r.bucket31_60),
        fmt(r.bucket61_90),
        fmt(r.bucket91mas),
        fmt(r.total),
      ]);
    } else {
      head = [["Período", "Cant.", "Débitos", "Créditos", "Neto"]];
      body = (
        resultados as {
          periodo: string;
          cantidad: number;
          debitos: number;
          creditos: number;
          neto: number;
        }[]
      ).map((r) => [r.periodo, r.cantidad, fmt(r.debitos), fmt(r.creditos), fmt(r.neto)]);
    }

    autoTable(doc, { head, body, startY: 90 });
    doc.save("consulta-cxc.pdf");
    toast.success("PDF generado: consulta-cxc.pdf");
  }

  if (loading) {
    return (
      <div className="p-4 text-muted">
        <i className="fas fa-spinner fa-spin me-2" />
        Cargando…
      </div>
    );
  }

  return (
    <div className="section-page">
      <div className="report-card">
        <h3>
          <i className="fas fa-user-clock" /> Balance por cliente
        </h3>
        <p className="report-card-desc">Saldo actual de cuentas por cobrar por cliente.</p>
        <div className="table-responsive">
          <table className="table table-compact">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th className="text-end">Balance (RD$)</th>
              </tr>
            </thead>
            <tbody>
              {balances.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong>{b.id}</strong>
                  </td>
                  <td>{b.nombre}</td>
                  <td className="text-end">RD$ {fmt(b.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="report-card">
        <h3>
          <i className="fas fa-search" /> Consulta por criterios
        </h3>
        <p className="report-card-desc">Filtre transacciones y genere reportes. Exporte a PDF.</p>

        <div
          className="consulta-filtros"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div>
            <label className="form-label">Tipo de reporte</label>
            <select
              className="form-select"
              value={tipoReporte}
              onChange={(e) => setTipoReporte(e.target.value)}
            >
              <option value="detalle">Transacciones por cliente / fecha</option>
              <option value="antiguedad">Antigüedad de saldos</option>
              <option value="periodo">Movimientos por período</option>
            </select>
          </div>
          <div>
            <label className="form-label">Cliente</label>
            <select
              className="form-select"
              value={filtros.clienteId}
              onChange={(e) => setFiltros((f) => ({ ...f, clienteId: e.target.value }))}
            >
              <option value="">Todos</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.nombre}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="form-label">Tipo movimiento</label>
            <select
              className="form-select"
              value={filtros.tipoMov}
              onChange={(e) => setFiltros((f) => ({ ...f, tipoMov: e.target.value }))}
            >
              <option value="">Todos</option>
              <option value="DB">DB</option>
              <option value="CR">CR</option>
            </select>
          </div>
          <div>
            <label className="form-label">Tipo documento</label>
            <input
              className="form-control"
              value={filtros.tipoDoc}
              onChange={(e) => setFiltros((f) => ({ ...f, tipoDoc: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label">Fecha desde</label>
            <input
              type="date"
              className="form-control"
              value={filtros.fechaDesde}
              onChange={(e) => setFiltros((f) => ({ ...f, fechaDesde: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label">Fecha hasta</label>
            <input
              type="date"
              className="form-control"
              value={filtros.fechaHasta}
              onChange={(e) => setFiltros((f) => ({ ...f, fechaHasta: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label">Monto mín.</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={filtros.montoMin}
              onChange={(e) => setFiltros((f) => ({ ...f, montoMin: e.target.value }))}
            />
          </div>
          <div>
            <label className="form-label">Monto máx.</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={filtros.montoMax}
              onChange={(e) => setFiltros((f) => ({ ...f, montoMax: e.target.value }))}
            />
          </div>
        </div>

        <div className="d-flex gap-2 mb-3 flex-wrap">
          <button type="button" className="btn btn-primary" onClick={buscar}>
            <i className="fas fa-search" /> Buscar
          </button>
          <button type="button" className="btn btn-outline-secondary" onClick={limpiar}>
            Limpiar filtros
          </button>
          <button type="button" className="btn btn-danger" onClick={exportarPDF}>
            <i className="fas fa-file-pdf" /> Exportar PDF
          </button>
        </div>

        {resumen && (
          <div className="section-stats" style={{ display: "grid", marginBottom: 16 }}>
            <div className="section-stat">
              <div className="section-stat-icon muted">
                <i className="fas fa-list" />
              </div>
              <div>
                <span className="section-stat-label">Resultados</span>
                <span className="section-stat-value">{resumen.n}</span>
              </div>
            </div>
            <div className="section-stat">
              <div className="section-stat-icon primary">
                <i className="fas fa-arrow-up" />
              </div>
              <div>
                <span className="section-stat-label">Débitos</span>
                <span className="section-stat-value">RD$ {fmt(resumen.db)}</span>
              </div>
            </div>
            <div className="section-stat">
              <div className="section-stat-icon success">
                <i className="fas fa-arrow-down" />
              </div>
              <div>
                <span className="section-stat-label">Créditos</span>
                <span className="section-stat-value">RD$ {fmt(resumen.cr)}</span>
              </div>
            </div>
            <div className="section-stat">
              <div className="section-stat-icon warning">
                <i className="fas fa-balance-scale" />
              </div>
              <div>
                <span className="section-stat-label">Balance neto</span>
                <span className="section-stat-value">RD$ {fmt(resumen.bal)}</span>
              </div>
            </div>
          </div>
        )}

        <div className="table-responsive">
          <table className="table-compact">
            <thead>
              {ultimoTipo === "detalle" && (
                <tr>
                  <th>ID</th>
                  <th>Mov.</th>
                  <th>Tipo doc.</th>
                  <th>No. doc.</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th className="text-end">Monto</th>
                </tr>
              )}
              {ultimoTipo === "antiguedad" && (
                <tr>
                  <th>Cliente</th>
                  <th className="text-end">0-30</th>
                  <th className="text-end">31-60</th>
                  <th className="text-end">61-90</th>
                  <th className="text-end">91+</th>
                  <th className="text-end">Total</th>
                </tr>
              )}
              {ultimoTipo === "periodo" && (
                <tr>
                  <th>Período</th>
                  <th>Cant.</th>
                  <th className="text-end">Débitos</th>
                  <th className="text-end">Créditos</th>
                  <th className="text-end">Neto</th>
                </tr>
              )}
            </thead>
            <tbody>
              {resultados.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <i className="fas fa-binoculars" />
                      <p>Use filtros y pulse Buscar.</p>
                    </div>
                  </td>
                </tr>
              ) : ultimoTipo === "detalle" ? (
                (resultados as Transaccion[]).map((t) => {
                  const cli = clientes.find((c) => c.id === t.clienteId);
                  return (
                    <tr key={t.id}>
                      <td>{t.id}</td>
                      <td>{t.tipoMovimiento}</td>
                      <td>{t.tipoDocumento}</td>
                      <td>{t.numeroDocumento}</td>
                      <td>{t.fecha}</td>
                      <td>{cli ? cli.nombre : t.clienteId}</td>
                      <td className="text-end">RD$ {fmt(t.monto)}</td>
                    </tr>
                  );
                })
              ) : ultimoTipo === "antiguedad" ? (
                (
                  resultados as {
                    clienteId: string;
                    cliente: string;
                    bucket0_30: number;
                    bucket31_60: number;
                    bucket61_90: number;
                    bucket91mas: number;
                    total: number;
                  }[]
                ).map((r) => (
                  <tr key={r.clienteId}>
                    <td>{r.cliente}</td>
                    <td className="text-end">RD$ {fmt(r.bucket0_30)}</td>
                    <td className="text-end">RD$ {fmt(r.bucket31_60)}</td>
                    <td className="text-end">RD$ {fmt(r.bucket61_90)}</td>
                    <td className="text-end">RD$ {fmt(r.bucket91mas)}</td>
                    <td className="text-end">RD$ {fmt(r.total)}</td>
                  </tr>
                ))
              ) : (
                (
                  resultados as {
                    periodo: string;
                    cantidad: number;
                    debitos: number;
                    creditos: number;
                    neto: number;
                  }[]
                ).map((r) => (
                  <tr key={r.periodo}>
                    <td>{r.periodo}</td>
                    <td>{r.cantidad}</td>
                    <td className="text-end">RD$ {fmt(r.debitos)}</td>
                    <td className="text-end">RD$ {fmt(r.creditos)}</td>
                    <td className="text-end">RD$ {fmt(r.neto)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
