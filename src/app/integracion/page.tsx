"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type Cfg = {
  enabled: boolean;
  auxiliarId: number;
  monedaId: number;
  tasaCambio: number;
  cuentaCxCCodigo: string;
  cuentaContraDebitoCodigo: string;
  cuentaContraCreditoCodigo: string;
  cuentaContraAsientoDbCodigo: string;
  cuentaContraAsientoCrCodigo: string;
};

export default function IntegracionPage() {
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/contabilidad-config");
      setCfg(await r.json());
      setLoading(false);
    })();
  }, []);

  async function guardarCfg() {
    if (!cfg) return;
    const res = await fetch("/api/contabilidad-config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cfg),
    });
    if (!res.ok) {
      toast.error("No se pudo guardar.");
      return;
    }
    setCfg(await res.json());
    toast.success("Configuración guardada.");
  }

  if (loading || !cfg) {
    return (
      <div className="p-4 text-muted">
        <i className="fas fa-spinner fa-spin me-2" />
        Cargando…
      </div>
    );
  }

  return (
    <div className="section-page container-fluid fade-in">
      <nav aria-label="breadcrumb" className="mb-3">
        <ol className="breadcrumb mb-0 small">
          <li className="breadcrumb-item">
            <Link href="/">Inicio</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Integración contable
          </li>
        </ol>
      </nav>

      <div className="d-flex align-items-start justify-content-between flex-wrap gap-3 mb-4">
        <p className="text-muted small mb-0" style={{ maxWidth: "42rem" }}>
          La URL del API contable y el token se configuran en el servidor con{" "}
          <code>CONTABILIDAD_API_URL</code> y <code>CONTABILIDAD_API_TOKEN</code> (archivo{" "}
          <code>.env</code> en <code>web/</code>). Los valores de abajo son los{" "}
          <strong>predeterminados</strong> del formulario de transacciones y asientos locales.
        </p>
        <Link href="/transacciones" className="btn btn-outline-secondary btn-sm flex-shrink-0">
          <i className="fas fa-arrow-left me-1" /> Volver a transacciones
        </Link>
      </div>

      <div className="card shadow-sm mb-4">
        <div className="card-header py-3">
          <h5 className="mb-0">
            <i className="fas fa-plug text-primary me-2" />
            Integración y valores por defecto
          </h5>
        </div>
        <div className="card-body">
          <div className="form-check mb-4">
            <input
              type="checkbox"
              className="form-check-input"
              id="int-en"
              checked={cfg.enabled}
              onChange={(e) => setCfg((c) => (c ? { ...c, enabled: e.target.checked } : c))}
            />
            <label className="form-check-label" htmlFor="int-en">
              Enviar automáticamente al guardar transacciones y asientos locales
            </label>
          </div>

          <div className="row g-3">
            <div className="col-md-3">
              <label className="form-label" htmlFor="int-aux">
                Auxiliar (id)
              </label>
              <input
                id="int-aux"
                type="number"
                min={1}
                className="form-control"
                value={cfg.auxiliarId}
                onChange={(e) =>
                  setCfg((c) =>
                    c ? { ...c, auxiliarId: Number(e.target.value) || 5 } : c
                  )
                }
              />
              <div className="form-text">Recomendado: 5 (Cuentas x Cobrar)</div>
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="int-mon">
                Moneda (id)
              </label>
              <input
                id="int-mon"
                type="number"
                min={1}
                className="form-control"
                value={cfg.monedaId}
                onChange={(e) =>
                  setCfg((c) =>
                    c ? { ...c, monedaId: Number(e.target.value) || 1 } : c
                  )
                }
              />
            </div>
            <div className="col-md-3">
              <label className="form-label" htmlFor="int-tasa">
                Tasa de cambio
              </label>
              <input
                id="int-tasa"
                type="number"
                step="0.0001"
                min={0}
                className="form-control"
                value={cfg.tasaCambio}
                onChange={(e) =>
                  setCfg((c) =>
                    c ? { ...c, tasaCambio: Number(e.target.value) || 1 } : c
                  )
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="int-cxc">
                Cuenta principal (código)
              </label>
              <input
                id="int-cxc"
                className="form-control"
                value={cfg.cuentaCxCCodigo}
                onChange={(e) =>
                  setCfg((c) => (c ? { ...c, cuentaCxCCodigo: e.target.value } : c))
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="int-cdb">
                Contra — crédito si movimiento DB
              </label>
              <input
                id="int-cdb"
                className="form-control"
                value={cfg.cuentaContraDebitoCodigo}
                onChange={(e) =>
                  setCfg((c) =>
                    c
                      ? {
                          ...c,
                          cuentaContraDebitoCodigo: e.target.value,
                          cuentaContraAsientoDbCodigo: e.target.value,
                        }
                      : c
                  )
                }
              />
            </div>
            <div className="col-md-4">
              <label className="form-label" htmlFor="int-ccr">
                Contra — débito si movimiento CR
              </label>
              <input
                id="int-ccr"
                className="form-control"
                value={cfg.cuentaContraCreditoCodigo}
                onChange={(e) =>
                  setCfg((c) =>
                    c
                      ? {
                          ...c,
                          cuentaContraCreditoCodigo: e.target.value,
                          cuentaContraAsientoCrCodigo: e.target.value,
                        }
                      : c
                  )
                }
              />
            </div>
          </div>

          <button type="button" className="btn btn-primary mt-4" onClick={guardarCfg}>
            <i className="fas fa-save me-2" />
            Guardar configuración
          </button>

          <hr className="my-4" />
          <p className="small text-muted mb-0">
            Los códigos deben existir en <code>GET /api/cuentas-contables</code> del contable. El
            servidor resuelve código → <code>cuenta.id</code> antes de <code>POST /api/asientos</code>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
