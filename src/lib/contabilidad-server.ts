import type { ContabCfgPublic } from "./contabilidadConfigServer";

function baseUrl(): string {
  const u = (process.env.CONTABILIDAD_API_URL || "http://151.242.194.24:8080").replace(/\/$/, "");
  return u;
}

function authHeaders(): Record<string, string> {
  const h: Record<string, string> = { Accept: "application/json" };
  const token = process.env.CONTABILIDAD_API_TOKEN?.trim();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export async function contabilidadRequest(
  method: string,
  apiPath: string,
  body?: unknown
): Promise<unknown> {
  const path = apiPath.startsWith("/") ? apiPath : `/${apiPath}`;
  const opts: RequestInit = {
    method,
    headers: { ...authHeaders() },
  };
  if (body !== undefined && method !== "GET" && method !== "HEAD") {
    (opts.headers as Record<string, string>)["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }

  const res = await fetch(`${baseUrl()}${path}`, opts);
  const text = await res.text();
  let data: unknown = text;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* texto */
  }

  if (!res.ok) {
    const msg =
      data && typeof data === "object" && data !== null && ("message" in data || "error" in data)
        ? String((data as { message?: string; error?: string }).message ||
            (data as { error?: string }).error)
        : typeof data === "string"
          ? data
          : text || res.statusText;
    const err = new Error(
      msg ||
        `HTTP ${res.status}. Si el servidor contable devolvió 500, revise logs del API o use token (Authorization).`
    ) as Error & { status?: number; data?: unknown };
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const CUENTAS_CACHE_MS = 5 * 60 * 1000;
let cuentasCatalogCache: unknown[] | null = null;
let cuentasCatalogCacheAt = 0;

export async function fetchCuentasContablesCatalog(forceRefresh = false): Promise<unknown[]> {
  if (
    !forceRefresh &&
    cuentasCatalogCache &&
    Date.now() - cuentasCatalogCacheAt < CUENTAS_CACHE_MS
  ) {
    return cuentasCatalogCache;
  }
  const data = await contabilidadRequest("GET", "/api/cuentas-contables");
  if (!Array.isArray(data)) {
    throw new Error("Respuesta inválida del catálogo de cuentas contables.");
  }
  cuentasCatalogCache = data;
  cuentasCatalogCacheAt = Date.now();
  return data;
}

function normCodigo(codigo: unknown): string {
  return String(codigo ?? "").trim().toLowerCase();
}

type CuentaRow = { codigo?: string; permiteMovimiento?: boolean; id?: number | null };

export function findCuentaIdByCodigo(cuentas: CuentaRow[], codigo: string): number {
  const want = normCodigo(codigo);
  if (!want) {
    throw new Error("Código de cuenta contable vacío.");
  }
  const matches = cuentas.filter((x) => normCodigo(x.codigo) === want);
  if (matches.length === 0) {
    throw new Error(`No hay cuenta contable con código "${String(codigo).trim()}" en el sistema contable.`);
  }
  const movable = matches.find((x) => x.permiteMovimiento === true);
  const picked = movable || matches[0];
  if (picked.id == null) {
    throw new Error(`La cuenta "${String(codigo).trim()}" no tiene id válido.`);
  }
  return Number(picked.id);
}

function cuentaRefId(cuentas: CuentaRow[], codigo: string) {
  return { id: findCuentaIdByCodigo(cuentas, codigo) };
}

export function buildPayloadFromTransaccion(
  t: {
    id: string;
    tipoMovimiento: string;
    tipoDocumento: string;
    numeroDocumento: string;
    fecha: string;
    clienteId: string;
    monto: string;
  },
  clienteNombre: string,
  cfg: ContabCfgPublic,
  cuentas: CuentaRow[]
) {
  const monto = parseFloat(t.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    throw new Error("Monto inválido para contabilidad");
  }

  const desc = `CXC | ${t.tipoDocumento} ${t.numeroDocumento} | ${clienteNombre || t.clienteId} | Ref ${t.id}`;

  const detalles =
    t.tipoMovimiento === "DB"
      ? [
          { cuenta: cuentaRefId(cuentas, cfg.cuentaCxCCodigo), tipoMovimiento: "Debito", monto },
          {
            cuenta: cuentaRefId(cuentas, cfg.cuentaContraDebitoCodigo),
            tipoMovimiento: "Credito",
            monto,
          },
        ]
      : [
          { cuenta: cuentaRefId(cuentas, cfg.cuentaCxCCodigo), tipoMovimiento: "Credito", monto },
          {
            cuenta: cuentaRefId(cuentas, cfg.cuentaContraCreditoCodigo),
            tipoMovimiento: "Debito",
            monto,
          },
        ];

  return {
    descripcion: desc,
    auxiliar: { id: Number(cfg.auxiliarId) },
    fechaAsiento: t.fecha,
    montoTotal: monto,
    detalles,
    estado: true,
    moneda: { id: Number(cfg.monedaId) },
    tasaCambio: Number(cfg.tasaCambio) || 1,
    montoTotalDop: monto,
  };
}

export function buildPayloadFromAsientoLocal(
  a: {
    descripcion: string;
    clienteId: string;
    cuentaContable: string;
    tipoMovimiento: string;
    monto: string;
    fecha: string;
  },
  clienteNombre: string,
  cfg: ContabCfgPublic,
  cuentas: CuentaRow[]
) {
  const monto = parseFloat(a.monto);
  if (!Number.isFinite(monto) || monto <= 0) {
    throw new Error("Monto inválido para contabilidad");
  }

  const desc = `${a.descripcion} | ${clienteNombre || a.clienteId}`;
  const isDb = a.tipoMovimiento === "DB";
  const detalles = isDb
    ? [
        { cuenta: cuentaRefId(cuentas, a.cuentaContable), tipoMovimiento: "Debito", monto },
        {
          cuenta: cuentaRefId(cuentas, cfg.cuentaContraAsientoDbCodigo),
          tipoMovimiento: "Credito",
          monto,
        },
      ]
    : [
        { cuenta: cuentaRefId(cuentas, a.cuentaContable), tipoMovimiento: "Credito", monto },
        {
          cuenta: cuentaRefId(cuentas, cfg.cuentaContraAsientoCrCodigo),
          tipoMovimiento: "Debito",
          monto,
        },
      ];

  return {
    descripcion: desc,
    auxiliar: { id: Number(cfg.auxiliarId) },
    fechaAsiento: a.fecha,
    montoTotal: monto,
    detalles,
    estado: true,
    moneda: { id: Number(cfg.monedaId) },
    tasaCambio: Number(cfg.tasaCambio) || 1,
    montoTotalDop: monto,
  };
}

export async function registrarAsientoContable(body: unknown): Promise<{ id?: number }> {
  const data = await contabilidadRequest("POST", "/api/asientos", body);
  return data && typeof data === "object" ? (data as { id?: number }) : {};
}

export async function eliminarAsientoContable(id: number): Promise<unknown> {
  return contabilidadRequest("DELETE", `/api/asientos/${encodeURIComponent(String(id))}`);
}

export async function registrarDesdeTransaccion(
  t: Parameters<typeof buildPayloadFromTransaccion>[0],
  clienteNombre: string,
  cfgResolved: ContabCfgPublic
): Promise<number> {
  const cuentas = (await fetchCuentasContablesCatalog()) as CuentaRow[];
  const body = buildPayloadFromTransaccion(t, clienteNombre, cfgResolved, cuentas);
  const data = await registrarAsientoContable(body);
  if (data && data.id != null) return Number(data.id);
  throw new Error("La API no devolvió id del asiento");
}

export async function registrarDesdeAsientoLocal(
  a: Parameters<typeof buildPayloadFromAsientoLocal>[0],
  clienteNombre: string,
  cfg: ContabCfgPublic
): Promise<number> {
  const cuentas = (await fetchCuentasContablesCatalog()) as CuentaRow[];
  const body = buildPayloadFromAsientoLocal(a, clienteNombre, cfg, cuentas);
  const data = await registrarAsientoContable(body);
  if (data && data.id != null) return Number(data.id);
  throw new Error("La API no devolvió id del asiento");
}
