"use client";

import { useConfirm } from "@/components/ConfirmProvider";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

type Cliente = {
  id: string;
  nombre: string;
  cedula: string;
  limiteCredito: string;
  estado: string;
};

export default function ClientesPage() {
  const confirm = useConfirm();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState({
    id: "",
    nombre: "",
    cedula: "",
    limiteCredito: "",
    estado: "Activo",
  });

  async function reload() {
    const r = await fetch("/api/clientes");
    setClientes(await r.json());
  }

  useEffect(() => {
    (async () => {
      await reload();
      setLoading(false);
    })();
  }, []);

  const filtrados = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return clientes;
    return clientes.filter(
      (c) =>
        (c.id || "").toLowerCase().includes(s) ||
        (c.nombre || "").toLowerCase().includes(s) ||
        (c.cedula || "").toLowerCase().includes(s)
    );
  }, [clientes, q]);

  const stats = useMemo(() => {
    const activos = clientes.filter((c) => c.estado === "Activo").length;
    return { activos, inactivos: clientes.length - activos };
  }, [clientes]);

  function resetForm() {
    setForm({
      id: "",
      nombre: "",
      cedula: "",
      limiteCredito: "",
      estado: "Activo",
    });
    setEditId(null);
    setErr("");
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const row = {
      id: form.id.trim(),
      nombre: form.nombre.trim(),
      cedula: form.cedula.trim(),
      limiteCredito: form.limiteCredito,
      estado: form.estado,
    };
    if (!row.id || !row.nombre || !row.cedula) {
      setErr("Complete los campos obligatorios.");
      return;
    }

    if (editId) {
      const res = await fetch(`/api/clientes/${encodeURIComponent(editId)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr((j as { error?: string }).error || "Error al actualizar.");
        return;
      }
      toast.success("Cliente actualizado.");
    } else {
      const res = await fetch("/api/clientes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(row),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr((j as { error?: string }).error || "Error al guardar.");
        return;
      }
      toast.success("Cliente guardado.");
    }
    await reload();
    resetForm();
  }

  function editar(c: Cliente) {
    setEditId(c.id);
    setForm({
      id: c.id,
      nombre: c.nombre,
      cedula: c.cedula,
      limiteCredito: String(c.limiteCredito),
      estado: c.estado,
    });
    setErr("");
  }

  async function eliminar(c: Cliente) {
    const ok = await confirm("¿Eliminar este cliente?");
    if (!ok) return;
    const res = await fetch(`/api/clientes/${encodeURIComponent(c.id)}`, { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error((j as { error?: string }).error || "No se pudo eliminar.");
      return;
    }
    if (editId === c.id) resetForm();
    await reload();
    toast.success("Cliente eliminado.");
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
      <div className="section-stats" id="clientes-stats">
        <div className="section-stat">
          <div className="section-stat-icon primary">
            <i className="fas fa-users" />
          </div>
          <div>
            <span className="section-stat-label">Total clientes</span>
            <span className="section-stat-value">{clientes.length}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon success">
            <i className="fas fa-user-check" />
          </div>
          <div>
            <span className="section-stat-label">Activos</span>
            <span className="section-stat-value">{stats.activos}</span>
          </div>
        </div>
        <div className="section-stat">
          <div className="section-stat-icon danger">
            <i className="fas fa-user-times" />
          </div>
          <div>
            <span className="section-stat-label">Inactivos</span>
            <span className="section-stat-value">{stats.inactivos}</span>
          </div>
        </div>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header bg-primary text-white">
          <h5 className="mb-0">{editId ? "Editando cliente" : "Registro de Nuevo Cliente"}</h5>
        </div>
        <div className="card-body">
          <form onSubmit={onSubmit}>
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">Identificador (ID)</label>
                <input
                  className="form-control"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  disabled={!!editId}
                  required
                />
              </div>
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">Nombre completo</label>
                <input
                  className="form-control"
                  value={form.nombre}
                  onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="row">
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Cédula</label>
                <input
                  className="form-control"
                  value={form.cedula}
                  onChange={(e) => setForm((f) => ({ ...f, cedula: e.target.value }))}
                  required
                />
              </div>
              <div className="col-md-4 mb-3">
                <label className="form-label fw-bold">Límite de crédito</label>
                <div className="input-group">
                  <span className="input-group-text">RD$</span>
                  <input
                    type="number"
                    className="form-control"
                    value={form.limiteCredito}
                    onChange={(e) => setForm((f) => ({ ...f, limiteCredito: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="col-md-4 mb-3">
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
            <div className="d-flex gap-2 mt-3">
              <button type="submit" className="btn btn-success px-4">
                <i className="fas fa-save" /> {editId ? "Actualizar" : "Guardar"}
              </button>
              {editId && (
                <button type="button" className="btn btn-secondary" onClick={resetForm}>
                  Cancelar
                </button>
              )}
            </div>
            {err && (
              <div className="alert alert-danger mt-3" role="alert">
                {err}
              </div>
            )}
          </form>
        </div>
      </div>

      <div className="card shadow-sm">
        <div className="card-header flex-header">
          <h5 className="mb-0 text-secondary">Base de datos de clientes</h5>
          <div className="search-input-wrapper">
            <i className="fas fa-search" />
            <input
              className="form-control"
              placeholder="Buscar..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
        <div className="card-body p-0">
          <p className="results-count" style={{ margin: "12px 20px 0" }}>
            Mostrando <strong>{filtrados.length}</strong> cliente(s).
          </p>
          <div className="table-responsive">
            <table className="table table-striped table-hover mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th className="ps-4">ID</th>
                  <th>Nombre</th>
                  <th>Cédula</th>
                  <th>Límite</th>
                  <th>Estado</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id}>
                    <td className="ps-4 fw-bold">{c.id}</td>
                    <td>{c.nombre}</td>
                    <td>{c.cedula}</td>
                    <td>
                      RD${" "}
                      {parseFloat(c.limiteCredito || "0").toLocaleString("es-DO", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td>
                      <span
                        className={"badge " + (c.estado === "Activo" ? "bg-success" : "bg-secondary")}
                      >
                        {c.estado}
                      </span>
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary me-2"
                        onClick={() => editar(c)}
                      >
                        <i className="fas fa-edit" /> Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        onClick={() => eliminar(c)}
                      >
                        <i className="fas fa-trash-alt" /> Eliminar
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
