"use client";

import { useConfirm } from "@/components/ConfirmProvider";
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type Cliente = { id: string; nombre: string };
type Asiento = {
  id: string;
  descripcion: string;
  clienteId: string;
  cuentaContable: string;
  tipoMovimiento: string;
  monto: string;
  fecha: string;
  estado: string;
  asientoContableId?: number | null;
  contabilidadSyncError?: string | null;
};

export default function AsientosPage() {
  const confirm = useConfirm();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [asientos, setAsientos] = useState<Asiento[]>([]);
  const [integEnabled, setIntegEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [form, setForm] = useState({
    descripcion: "",
    clienteId: "",
    cuentaContable: "",
    tipoMovimiento: "DB",
    monto: "",
    fecha: "",
  });
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    const [c, a, cfg] = await Promise.all([
      fetch("/api/clientes").then((r) => r.json()),
      fetch("/api/asientos").then((r) => r.json()),
      fetch("/api/contabilidad-config").then((r) => r.json()),
    ]);
    setClientes(c);
    setAsientos(a);
    setIntegEnabled(!!cfg.enabled);
  }, []);

  useEffect(() => {
    (async () => {
      await reload();
      setLoading(false);
    })();
  }, [reload]);

  const filtrados = useMemo(() => {
    let a = [...asientos];
    if (desde) a = a.filter((x) => x.fecha >= desde);
    if (hasta) a = a.filter((x) => x.fecha <= hasta);
    return a;
  }, [asientos, desde, hasta]);

  const stats = useMemo(() => {
    const nuevos = asientos.filter((x) => x.estado === "Nuevo").length;
    const anulados = asientos.filter((x) => x.estado === "Anulado").length;
    return { nuevos, anulados };
  }, [asientos]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const datos = {
      descripcion: form.descripcion.trim(),
      clienteId: form.clienteId,
      cuentaContable: form.cuentaContable.trim(),
      tipoMovimiento: form.tipoMovimiento,
      monto: form.monto,
      fecha: form.fecha,
      estado: "Nuevo",
    };

    try {
      const res = await fetch("/api/asientos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      });
      const saved = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((saved as { error?: string }).error || "Error al guardar.");
        return;
      }
      const row = saved as Asiento;
      toast.success("Asiento registrado.");
      if (row.contabilidadSyncError) {
        toast.error("Contabilidad: " + row.contabilidadSyncError, { duration: 6500 });
      } else if (integEnabled && row.asientoContableId) {
        toast.success("Asiento contable #" + row.asientoContableId, { duration: 3500 });
      }
      setForm({
        descripcion: "",
        clienteId: "",
        cuentaContable: "",
        tipoMovimiento: "DB",
        monto: "",
        fecha: "",
      });
      await reload();
    } finally {
      setSaving(false);
    }
  }

  async function anular(a: Asiento) {
    const ok = await confirm("¿Anular este asiento?");
    if (!ok) return;

    let res = await fetch(`/api/asientos/${encodeURIComponent(a.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "anular" }),
    });
    if (res.status === 409) {
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (j.error === "REMOTE_DELETE_FAILED") {
        const force = await confirm(
          "No se pudo anular en contabilidad. ¿Marcar anulado solo en este sistema?"
        );
        if (!force) return;
        res = await fetch(`/api/asientos/${encodeURIComponent(a.id)}?force=1`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "anular" }),
        });
      }
    }
    if (!res.ok) {
      toast.error("No se pudo anular.");
      return;
    }
    await reload();
    toast.success("Asiento anulado.");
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
    <div className="section-page container-fluid fade-in">
      <div className="section-stats" id="asientos-stats">
        <div className="section-stat">
          <div className="section-stat-icon primary">
            <i className="fas fa-book" />
          </div>
          <div>
            <span className="section-stat-label">Total asientos</span>
            <span className="section-stat-value">{asientos.length}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon success">
            <i className="fas fa-check" />
          </div>
          <div>
            <span className="section-stat-label">Nuevos</span>
            <span className="section-stat-value">{stats.nuevos}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon danger">
            <i className="fas fa-ban" />
          </div>
          <div>
            <span className="section-stat-label">Anulados</span>
            <span className="section-stat-value">{stats.anulados}</span>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-dark text-white">
          <h5 className="mb-0">Registro de movimiento contable</h5>
        </div>
        <div className="card-body">
          <form onSubmit={onSubmit}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">Descripción</label>
                <input
                  className="form-control"
                  value={form.descripcion}
                  onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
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
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="row">
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Cuenta contable</label>
                <input
                  className="form-control"
                  value={form.cuentaContable}
                  onChange={(e) => setForm((f) => ({ ...f, cuentaContable: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Tipo</label>
                <select
                  className="form-select"
                  value={form.tipoMovimiento}
                  onChange={(e) => setForm((f) => ({ ...f, tipoMovimiento: e.target.value }))}
                >
                  <option value="DB">DB - Débito</option>
                  <option value="CR">CR - Crédito</option>
                </select>
              </div>
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Monto</label>
                <div className="input-group">
                  <span className="input-group-text">RD$</span>
                  <input
                    type="number"
                    step="0.01"
                    className="form-control"
                    value={form.monto}
                    onChange={(e) => setForm((f) => ({ ...f, monto: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Fecha</label>
                <input
                  type="date"
                  className="form-control"
                  value={form.fecha}
                  onChange={(e) => setForm((f) => ({ ...f, fecha: e.target.value }))}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary px-4" disabled={saving}>
              {saving ? "Guardando…" : "Registrar asiento"}
            </button>
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header flex-header">
          <h5 className="mb-0 text-secondary">Historial</h5>
          <div className="section-toolbar d-flex gap-2">
            <input
              type="date"
              className="form-control form-control-sm"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
            <input
              type="date"
              className="form-control form-control-sm"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body p-0">
          <p className="results-count" style={{ margin: "12px 20px 0" }}>
            Mostrando <strong>{filtrados.length}</strong> asiento(s).
          </p>
          <div className="table-responsive">
            <table className="table table-striped mb-0">
              <thead className="table-light">
                <tr>
                  <th>Fecha</th>
                  <th>Descripción</th>
                  <th>Cliente</th>
                  <th>Cuenta</th>
                  <th>Tipo</th>
                  <th className="text-end">Monto</th>
                  <th>Contab.</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((a) => {
                  const cli = clientes.find((c) => c.id === a.clienteId);
                  return (
                    <tr key={a.id}>
                      <td>{a.fecha}</td>
                      <td>{a.descripcion}</td>
                      <td>{cli ? cli.nombre : "N/A"}</td>
                      <td>
                        <code>{a.cuentaContable}</code>
                      </td>
                      <td>
                        <span
                          className={
                            "badge " + (a.tipoMovimiento === "DB" ? "bg-primary" : "bg-success")
                          }
                        >
                          {a.tipoMovimiento}
                        </span>
                      </td>
                      <td className="text-end">
                        RD${" "}
                        {parseFloat(a.monto).toLocaleString("es-DO", {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="small">
                        {a.asientoContableId ? (
                          <span className="badge bg-success">#{a.asientoContableId}</span>
                        ) : a.contabilidadSyncError ? (
                          <span className="badge bg-warning text-dark">Error</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td>
                        <span
                          className={"badge " + (a.estado === "Nuevo" ? "bg-info" : "bg-danger")}
                        >
                          {a.estado}
                        </span>
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          disabled={a.estado === "Anulado"}
                          onClick={() => anular(a)}
                        >
                          Anular
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
