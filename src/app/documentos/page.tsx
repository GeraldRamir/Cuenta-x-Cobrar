"use client";

import { useConfirm } from "@/components/ConfirmProvider";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type Documento = {
  id: string;
  descripcion: string;
  cuentaContable: string;
  estado: string;
};

export default function DocumentosPage() {
  const confirm = useConfirm();
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    id: "",
    descripcion: "",
    cuentaContable: "",
    estado: "Activo",
  });

  async function reload() {
    const r = await fetch("/api/documentos");
    setDocumentos(await r.json());
  }

  useEffect(() => {
    (async () => {
      await reload();
      setLoading(false);
    })();
  }, []);

  const filtrados = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return documentos;
    return documentos.filter(
      (d) =>
        (d.id || "").toLowerCase().includes(s) ||
        (d.descripcion || "").toLowerCase().includes(s) ||
        (d.cuentaContable || "").toLowerCase().includes(s)
    );
  }, [documentos, q]);

  const stats = useMemo(() => {
    const a = documentos.filter((d) => d.estado === "Activo").length;
    return { a, i: documentos.length - a };
  }, [documentos]);

  function reset() {
    setForm({ id: "", descripcion: "", cuentaContable: "", estado: "Activo" });
    setEditId(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const row = {
      id: form.id.trim(),
      descripcion: form.descripcion.trim(),
      cuentaContable: form.cuentaContable.trim(),
      estado: form.estado,
    };

    if (editId) {
      const res = await fetch(`/api/documentos/${encodeURIComponent(editId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      if (!res.ok) {
        toast.error("Error al actualizar.");
        return;
      }
      toast.success("Tipo actualizado.");
    } else {
      const res = await fetch("/api/documentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error((j as { error?: string }).error || "Error al guardar.");
        return;
      }
      toast.success("Tipo guardado.");
    }
    await reload();
    reset();
  }

  function editar(d: Documento) {
    setEditId(d.id);
    setForm({
      id: d.id,
      descripcion: d.descripcion,
      cuentaContable: d.cuentaContable,
      estado: d.estado,
    });
  }

  async function eliminar(d: Documento) {
    const ok = await confirm("¿Eliminar este tipo de documento?");
    if (!ok) return;
    const res = await fetch(`/api/documentos/${encodeURIComponent(d.id)}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("No se pudo eliminar.");
      return;
    }
    await reload();
    reset();
    toast.success("Tipo de documento eliminado.");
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
      <div className="section-stats">
        <div className="section-stat">
          <div className="section-stat-icon primary">
            <i className="fas fa-file-alt" />
          </div>
          <div>
            <span className="section-stat-label">Total</span>
            <span className="section-stat-value">{documentos.length}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon success">
            <i className="fas fa-check-circle" />
          </div>
          <div>
            <span className="section-stat-label">Activos</span>
            <span className="section-stat-value">{stats.a}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon danger">
            <i className="fas fa-times-circle" />
          </div>
          <div>
            <span className="section-stat-label">Inactivos</span>
            <span className="section-stat-value">{stats.i}</span>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-primary text-white">
          <h5 className="mb-0">
            {editId ? "Editando tipo de documento" : "Registrar tipo de documento"}
          </h5>
        </div>
        <div className="card-body">
          <form onSubmit={onSubmit}>
            <div className="row">
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Identificador</label>
                <input
                  className="form-control"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  disabled={!!editId}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Descripción</label>
                <input
                  className="form-control"
                  value={form.descripcion}
                  onChange={(e) => setForm((f) => ({ ...f, descripcion: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-3 mb-3">
                <label className="form-label fw-bold">Cuenta contable</label>
                <input
                  className="form-control"
                  value={form.cuentaContable}
                  onChange={(e) => setForm((f) => ({ ...f, cuentaContable: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-2 mb-3">
                <label className="form-label fw-bold">Estado</label>
                <select
                  className="form-select"
                  value={form.estado}
                  onChange={(e) => setForm((f) => ({ ...f, estado: e.target.value }))}
                >
                  <option value="Activo">Activo</option>
                  <option value="Inactivo">Inactivo</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-success px-4">
              <i className="fas fa-save" /> Guardar
            </button>
            {editId && (
              <button type="button" className="btn btn-secondary ms-2" onClick={reset}>
                Cancelar
              </button>
            )}
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header flex-header">
          <h5 className="mb-0 text-secondary">Lista de tipos</h5>
          <div className="search-input-wrapper">
            <i className="fas fa-search" />
            <input
              className="form-control"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar..."
            />
          </div>
        </div>
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-striped mb-0">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">ID</th>
                  <th>Descripción</th>
                  <th>Cuenta</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((d) => (
                  <tr key={d.id}>
                    <td className="ps-4 fw-bold">{d.id}</td>
                    <td>{d.descripcion}</td>
                    <td>
                      <code>{d.cuentaContable}</code>
                    </td>
                    <td>{d.estado}</td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary me-2"
                        onClick={() => editar(d)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => eliminar(d)}
                      >
                        Eliminar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
