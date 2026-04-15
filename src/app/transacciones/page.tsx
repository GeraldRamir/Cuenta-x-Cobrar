"use client";

import { useConfirm } from "@/components/ConfirmProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type Cliente = { id: string; nombre: string };
type ContabCfg = {
  enabled: boolean;
  cuentaCxCCodigo: string;
  cuentaContraDebitoCodigo: string;
  cuentaContraCreditoCodigo: string;
  monedaId: number;
  auxiliarId: number;
};
type Transaccion = {
  id: string;
  tipoMovimiento: string;
  tipoDocumento: string;
  numeroDocumento: string;
  fecha: string;
  clienteId: string;
  monto: string;
  cuentaPrincipalCodigo: string;
  cuentaContraDebitoCodigo: string;
  cuentaContraCreditoCodigo: string;
  monedaId: string;
  auxiliarId: string;
  asientoContableId?: number | null;
  contabilidadSyncError?: string | null;
};

function defaultsFromCfg(c: ContabCfg) {
  return {
    cuentaPrincipalCodigo: c.cuentaCxCCodigo,
    cuentaContraDebitoCodigo: c.cuentaContraDebitoCodigo,
    cuentaContraCreditoCodigo: c.cuentaContraCreditoCodigo,
    monedaId: String(c.monedaId),
    auxiliarId: String(c.auxiliarId),
  };
}

export default function TransaccionesPage() {
  const confirm = useConfirm();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [transacciones, setTransacciones] = useState<Transaccion[]>([]);
  const [integCfg, setIntegCfg] = useState<ContabCfg | null>(null);
  const [loading, setLoading] = useState(true);

  const [filtros, setFiltros] = useState({
    desde: "",
    hasta: "",
    clienteId: "",
    tipo: "",
  });
  const [form, setForm] = useState({
    id: "",
    tipoMovimiento: "",
    tipoDocumento: "",
    numeroDocumento: "",
    fecha: "",
    clienteId: "",
    monto: "",
    cuentaPrincipalCodigo: "",
    cuentaContraDebitoCodigo: "",
    cuentaContraCreditoCodigo: "",
    monedaId: "1",
    auxiliarId: "5",
  });
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    const [c, t, cfgRes] = await Promise.all([
      fetch("/api/clientes").then((r) => r.json()),
      fetch("/api/transacciones").then((r) => r.json()),
      fetch("/api/contabilidad-config").then((r) => r.json()),
    ]);
    setClientes(c);
    setTransacciones(t);
    setIntegCfg(cfgRes);
    return cfgRes as ContabCfg;
  }, []);

  useEffect(() => {
    (async () => {
      const cfg = await reload();
      setForm((f) => ({ ...f, ...defaultsFromCfg(cfg) }));
      setLoading(false);
    })();
  }, [reload]);

  const filtradas = useMemo(() => {
    let t = [...transacciones];
    if (filtros.desde) t = t.filter((x) => x.fecha >= filtros.desde);
    if (filtros.hasta) t = t.filter((x) => x.fecha <= filtros.hasta);
    if (filtros.clienteId) t = t.filter((x) => x.clienteId === filtros.clienteId);
    if (filtros.tipo) t = t.filter((x) => x.tipoMovimiento === filtros.tipo);
    return t;
  }, [transacciones, filtros]);

  const stats = useMemo(() => {
    let debitos = 0;
    let creditos = 0;
    let balance = 0;
    transacciones.forEach((t) => {
      const m = parseFloat(t.monto) || 0;
      if (t.tipoMovimiento === "DB") {
        debitos += m;
        balance += m;
      } else {
        creditos += m;
        balance -= m;
      }
    });
    return { debitos, creditos, balance };
  }, [transacciones]);

  const fmt = (n: number) =>
    "RD$ " +
    n.toLocaleString("es-DO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setSaving(true);
    const row = {
      id: form.id.trim(),
      tipoMovimiento: form.tipoMovimiento,
      tipoDocumento: form.tipoDocumento.trim(),
      numeroDocumento: form.numeroDocumento.trim(),
      fecha: form.fecha,
      clienteId: form.clienteId,
      monto: form.monto,
      cuentaPrincipalCodigo: form.cuentaPrincipalCodigo.trim(),
      cuentaContraDebitoCodigo: form.cuentaContraDebitoCodigo.trim(),
      cuentaContraCreditoCodigo: form.cuentaContraCreditoCodigo.trim(),
      monedaId: form.monedaId,
      auxiliarId: form.auxiliarId,
    };

    if (!["DB", "CR"].includes(row.tipoMovimiento)) {
      setErr("Tipo de movimiento inválido.");
      setSaving(false);
      return;
    }
    if (parseFloat(row.monto) <= 0) {
      setErr("El monto debe ser mayor que cero.");
      setSaving(false);
      return;
    }

    try {
      let res: Response;
      if (editId) {
        res = await fetch(`/api/transacciones/${encodeURIComponent(editId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(row),
        });
      } else {
        res = await fetch("/api/transacciones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(row),
        });
      }
      const saved = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr((saved as { error?: string }).error || "Error al guardar.");
        return;
      }

      const tSaved = saved as Transaccion;
      toast.success(editId ? "Transacción actualizada correctamente." : "Transacción creada correctamente.");
      if (tSaved.contabilidadSyncError) {
        toast.error("Contabilidad: " + tSaved.contabilidadSyncError, { duration: 6500 });
      } else if (integCfg?.enabled && tSaved.asientoContableId) {
        toast.success("Asiento contable #" + tSaved.asientoContableId, { duration: 3500 });
      }

      const cfg = await reload();
      const emptyBase = {
        id: "",
        tipoMovimiento: "",
        tipoDocumento: "",
        numeroDocumento: "",
        fecha: "",
        clienteId: "",
        monto: "",
        ...defaultsFromCfg(cfg),
      };
      setForm(emptyBase);
      setEditId(null);
    } finally {
      setSaving(false);
    }
  }

  async function eliminar(t: Transaccion) {
    const ok = await confirm("¿Eliminar esta transacción?");
    if (!ok) return;

    let res = await fetch(`/api/transacciones/${encodeURIComponent(t.id)}`, { method: "DELETE" });
    if (res.status === 409) {
      const j = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (j.error === "REMOTE_DELETE_FAILED") {
        const force = await confirm(
          "No se pudo eliminar el asiento en contabilidad. ¿Eliminar solo en este sistema?"
        );
        if (!force) return;
        res = await fetch(`/api/transacciones/${encodeURIComponent(t.id)}?force=1`, {
          method: "DELETE",
        });
      }
    }
    if (!res.ok) {
      toast.error("No se pudo eliminar.");
      return;
    }
    if (editId === t.id) {
      setEditId(null);
      const cfg = integCfg || (await fetch("/api/contabilidad-config").then((r) => r.json()));
      setForm({
        id: "",
        tipoMovimiento: "",
        tipoDocumento: "",
        numeroDocumento: "",
        fecha: "",
        clienteId: "",
        monto: "",
        ...defaultsFromCfg(cfg),
      });
    }
    await reload();
    toast.success("Transacción eliminada.");
  }

  function editar(t: Transaccion) {
    const cfg = integCfg;
    setEditId(t.id);
    setForm({
      id: t.id,
      tipoMovimiento: t.tipoMovimiento,
      tipoDocumento: t.tipoDocumento,
      numeroDocumento: t.numeroDocumento,
      fecha: t.fecha,
      clienteId: t.clienteId,
      monto: String(t.monto),
      cuentaPrincipalCodigo:
        t.cuentaPrincipalCodigo ?? (cfg?.cuentaCxCCodigo || ""),
      cuentaContraDebitoCodigo:
        t.cuentaContraDebitoCodigo ?? (cfg?.cuentaContraDebitoCodigo || ""),
      cuentaContraCreditoCodigo:
        t.cuentaContraCreditoCodigo ?? (cfg?.cuentaContraCreditoCodigo || ""),
      monedaId: String(t.monedaId ?? cfg?.monedaId ?? 1),
      auxiliarId: String(t.auxiliarId ?? cfg?.auxiliarId ?? 5),
    });
    setErr("");
  }

  let sumDb = 0;
  let sumCr = 0;
  filtradas.forEach((t) => {
    const m = parseFloat(t.monto) || 0;
    if (t.tipoMovimiento === "DB") sumDb += m;
    else sumCr += m;
  });

  if (loading || !integCfg) {
    return (
      <div className="p-4 text-muted">
        <i className="fas fa-spinner fa-spin me-2" />
        Cargando…
      </div>
    );
  }

  return (
    <div className="section-page container-fluid fade-in">
      <div className="section-stats" id="transacciones-stats">
        <div className="section-stat">
          <div className="section-stat-icon muted">
            <i className="fas fa-list" />
          </div>
          <div>
            <span className="section-stat-label">Total transacciones</span>
            <span className="section-stat-value">{transacciones.length}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon primary">
            <i className="fas fa-arrow-down" />
          </div>
          <div>
            <span className="section-stat-label">Débitos (DB)</span>
            <span className="section-stat-value">{fmt(stats.debitos)}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon success">
            <i className="fas fa-arrow-up" />
          </div>
          <div>
            <span className="section-stat-label">Créditos (CR)</span>
            <span className="section-stat-value">{fmt(stats.creditos)}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon warning">
            <i className="fas fa-balance-scale" />
          </div>
          <div>
            <span className="section-stat-label">Balance</span>
            <span
              className="section-stat-value"
              style={{ color: stats.balance >= 0 ? "#059669" : "#dc2626" }}
            >
              {fmt(stats.balance)}
            </span>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-success text-white">
          <h5 className="mb-0">{editId ? "Editar transacción" : "Registro de nueva transacción"}</h5>
        </div>
        <div className="card-body">
          <form onSubmit={onSubmit}>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">ID transacción</label>
                <input
                  className="form-control"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  disabled={!!editId}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Tipo movimiento</label>
                <select
                  className="form-select"
                  value={form.tipoMovimiento}
                  onChange={(e) => setForm((f) => ({ ...f, tipoMovimiento: e.target.value }))}
                  required
                >
                  <option value="">Seleccione</option>
                  <option value="DB">DB - Débito</option>
                  <option value="CR">CR - Crédito</option>
                </select>
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Tipo documento</label>
                <input
                  className="form-control"
                  value={form.tipoDocumento}
                  onChange={(e) => setForm((f) => ({ ...f, tipoDocumento: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Número documento</label>
                <input
                  className="form-control"
                  value={form.numeroDocumento}
                  onChange={(e) => setForm((f) => ({ ...f, numeroDocumento: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Fecha</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.fecha}
                  onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Cliente</label>
                <select
                  className="form-select"
                  value={form.clienteId}
                  onChange={(e) => setForm((f) => ({ ...f, clienteId: e.target.value }))}
                  required
                >
                  <option value="">Seleccione</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id} — {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Monto</label>
                <div className="input-group">
                  <span className="input-group-text">RD$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="form-control"
                    value={form.monto}
                    onChange={(e) => setForm((f) => ({ ...f, monto: e.target.value }))}
                    required
                  />
                </div>
              </div>
            </div>

            <hr className="my-3" />
            <h6 className="text-secondary mb-3">
              <i className="fas fa-book me-2" aria-hidden />
              Asiento en contabilidad (códigos del API)
            </h6>
            <p className="small text-muted mb-3">
              Se completan con los valores por defecto de <strong>Integración</strong>; puede cambiarlos
              por transacción.
            </p>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Cuenta principal</label>
                <input
                  className="form-control"
                  value={form.cuentaPrincipalCodigo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cuentaPrincipalCodigo: e.target.value }))
                  }
                  placeholder="Ej. 1102-01"
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Contra (crédito si DB)</label>
                <input
                  className="form-control"
                  value={form.cuentaContraDebitoCodigo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cuentaContraDebitoCodigo: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Contra (débito si CR)</label>
                <input
                  className="form-control"
                  value={form.cuentaContraCreditoCodigo}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, cuentaContraCreditoCodigo: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Moneda (id)</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  value={form.monedaId}
                  onChange={(e) => setForm((f) => ({ ...f, monedaId: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Auxiliar (id)</label>
                <input
                  type="number"
                  min={1}
                  className="form-control"
                  value={form.auxiliarId}
                  onChange={(e) => setForm((f) => ({ ...f, auxiliarId: e.target.value }))}
                  required
                />
                <div className="form-text">Ej. 5 = Cuentas x Cobrar</div>
              </div>
            </div>

            <button type="submit" className="btn btn-success px-4" disabled={saving}>
              {saving ? "Guardando…" : "Guardar transacción"}
            </button>
            {err && <div className="alert alert-danger mt-3">{err}</div>}
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header flex-header">
          <h5 className="mb-0 text-secondary">Listado</h5>
          <div className="section-toolbar d-flex flex-wrap gap-2">
            <input
              type="date"
              className="form-control form-control-sm"
              value={filtros.desde}
              onChange={(e) => setFiltros((f) => ({ ...f, desde: e.target.value }))}
            />
            <input
              type="date"
              className="form-control form-control-sm"
              value={filtros.hasta}
              onChange={(e) => setFiltros((f) => ({ ...f, hasta: e.target.value }))}
            />
            <select
              className="form-select form-select-sm"
              value={filtros.clienteId}
              onChange={(e) => setFiltros((f) => ({ ...f, clienteId: e.target.value }))}
            >
              <option value="">Todos los clientes</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
            <select
              className="form-select form-select-sm"
              value={filtros.tipo}
              onChange={(e) => setFiltros((f) => ({ ...f, tipo: e.target.value }))}
            >
              <option value="">Todos los tipos</option>
              <option value="DB">Débito</option>
              <option value="CR">Crédito</option>
            </select>
          </div>
        </div>
        <div className="card-body p-0">
          <p className="results-count" style={{ margin: "12px 20px 0" }}>
            Mostrando <strong>{filtradas.length}</strong> transacción(es).
          </p>
          <div className="table-responsive">
            <table className="table table-striped table-hover mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">ID</th>
                  <th>Mov.</th>
                  <th>Tipo doc.</th>
                  <th>No. doc.</th>
                  <th>Fecha</th>
                  <th>Cliente</th>
                  <th className="text-end">Monto</th>
                  <th>Contab.</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((t) => {
                  const cli = clientes.find((c) => c.id === t.clienteId);
                  const nombre = cli ? cli.nombre : t.clienteId;
                  return (
                    <tr key={t.id}>
                      <td className="ps-4 fw-bold">{t.id}</td>
                      <td>
                        <span
                          className={
                            "badge " + (t.tipoMovimiento === "DB" ? "bg-primary" : "bg-success")
                          }
                        >
                          {t.tipoMovimiento}
                        </span>
                      </td>
                      <td>{t.tipoDocumento}</td>
                      <td>{t.numeroDocumento}</td>
                      <td>{t.fecha}</td>
                      <td>{nombre}</td>
                      <td className="text-end">
                        RD${" "}
                        {parseFloat(t.monto).toLocaleString("es-DO", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="small">
                        {t.asientoContableId ? (
                          <span className="badge bg-success">#{t.asientoContableId}</span>
                        ) : t.contabilidadSyncError ? (
                          <span
                            className="badge bg-warning text-dark"
                            title={t.contabilidadSyncError}
                          >
                            Error
                          </span>
                        ) : integCfg.enabled ? (
                          <span className="text-muted">—</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary me-2"
                          onClick={() => editar(t)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          onClick={() => eliminar(t)}
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={5} className="total-label">
                    Total (filtrado)
                  </td>
                  <td className="total-label">
                    Débitos: {fmt(sumDb)} · Créditos: {fmt(sumCr)}
                  </td>
                  <td className="text-end fw-bold">{fmt(sumDb - sumCr)}</td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
