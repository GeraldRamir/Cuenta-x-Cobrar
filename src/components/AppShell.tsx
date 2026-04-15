"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Toaster } from "react-hot-toast";
import { ConfirmProvider } from "./ConfirmProvider";
import type { ReactNode } from "react";

const NAV = [
  { href: "/", label: "Dashboard", icon: "fa-chart-line", end: true },
  { href: "/clientes", label: "Clientes", icon: "fa-users" },
  { href: "/documentos", label: "Tipos de Documento", icon: "fa-file-alt" },
  { href: "/transacciones", label: "Transacciones", icon: "fa-exchange-alt" },
  { href: "/asientos", label: "Asientos Contables", icon: "fa-book" },
  { href: "/consultas", label: "Consultas", icon: "fa-search" },
  { href: "/integracion", label: "Integración", icon: "fa-plug" },
] as const;

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Resumen general del sistema" },
  "/clientes": { title: "Clientes", subtitle: "Gestión de clientes y límites de crédito" },
  "/documentos": { title: "Tipos de Documento", subtitle: "Configuración de documentos" },
  "/transacciones": { title: "Transacciones", subtitle: "Registro y consulta de movimientos" },
  "/asientos": { title: "Asientos Contables", subtitle: "Libro diario e integración con contabilidad" },
  "/consultas": { title: "Consultas", subtitle: "Reportes y búsquedas" },
  "/integracion": { title: "Integración contable", subtitle: "Conexión al sistema contable central" },
};

const toastStyle = {
  background: "#323232",
  color: "#fff",
  padding: "14px 18px",
  borderRadius: "4px",
  fontSize: "14px",
  boxShadow: "0 4px 12px rgba(0,0,0,0.28)",
  maxWidth: "420px",
};

function navActive(pathname: string, href: string, end?: boolean) {
  if (end) return pathname === href;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const meta = TITLES[pathname] || TITLES["/"];
  const hoy = new Date().toLocaleDateString("es-DO", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <ConfirmProvider>
      <div className="layout">
        <aside className="sidebar" aria-label="Navegación principal">
          <div className="sidebar-brand">
            <div className="sidebar-brand-icon" aria-hidden="true">
              <i className="fas fa-file-invoice-dollar" />
            </div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-title">Cuentas por Cobrar</span>
              <span className="sidebar-brand-subtitle">Next.js + Prisma</span>
            </div>
          </div>

          <nav className="sidebar-nav">
            <ul>
              {NAV.map((item) => {
                const end = "end" in item ? item.end : false;
                const active = navActive(pathname, item.href, end);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={"nav-item" + (active ? " active" : "")}
                      style={{ textDecoration: "none", color: "inherit" }}
                    >
                      <i className={"fas " + item.icon} />
                      <span>{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-footer-line" />
            <span className="sidebar-version">v3</span>
          </div>
        </aside>

        <main className="main">
          <header className="header">
            <div className="header-left">
              <h1 className="header-title">{meta.title}</h1>
              <p className="header-subtitle">{meta.subtitle}</p>
            </div>
            <div className="header-right">
              <div className="header-date">
                <i className="fas fa-calendar-alt" />
                <span>{hoy}</span>
              </div>
            </div>
          </header>

          <section id="contenido" className="contenido">
            {children}
          </section>
        </main>
      </div>
      <Toaster
        position="bottom-center"
        containerStyle={{ bottom: 24 }}
        toastOptions={{
          duration: 4200,
          style: toastStyle,
          success: {
            iconTheme: { primary: "#81c784", secondary: "#323232" },
          },
          error: {
            duration: 5500,
            iconTheme: { primary: "#e57373", secondary: "#323232" },
          },
        }}
      />
    </ConfirmProvider>
  );
}
