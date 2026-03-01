import { useEffect } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { useUIStore } from "@/stores/uiStore";
import { Button } from "@/components/Button";

const nav = [
  { to: "/", label: "Dashboard" },
  { to: "/clientes", label: "Clientes" },
  { to: "/vehiculos", label: "Vehículos" },
  { to: "/ordenes", label: "Órdenes" },
  { to: "/repuestos", label: "Repuestos" },
  { to: "/agenda", label: "Agenda" },
  { to: "/mecanicos", label: "Mecánicos" },
  { to: "/proveedores", label: "Proveedores" },
  { to: "/directorio", label: "Directorio" },
];

export function MainLayout() {
  const { user, logout } = useAuthStore();
  const { darkMode, toggleDarkMode, sidebarOpen, setSidebarOpen } = useUIStore();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen flex">
      <aside
        className={`
          fixed inset-y-0 left-0 z-40 w-64 border-r border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800
          transform transition-transform duration-200 lg:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="flex h-14 items-center justify-between px-4 border-b border-gray-200 dark:border-gray-700">
          <Link to="/" className="font-semibold text-primary-600 dark:text-primary-400">
            TallerApp
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Cerrar menú"
          >
            <span className="text-xl">×</span>
          </button>
        </div>
        <nav className="p-2 space-y-0.5">
          {nav.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`
                block rounded-lg px-3 py-2 text-sm font-medium
                ${location.pathname === to || (to !== "/" && location.pathname.startsWith(to + "/"))
                  ? "bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300"
                  : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"}
              `}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 dark:border-gray-700 dark:bg-gray-800/95">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Abrir menú"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="rounded p-2 hover:bg-gray-100 dark:hover:bg-gray-700"
              aria-label={darkMode ? "Modo claro" : "Modo oscuro"}
            >
              {darkMode ? "☀️" : "🌙"}
            </button>
            <span className="text-sm text-gray-600 dark:text-gray-400 hidden sm:inline">
              {user.name || user.email}
            </span>
            <Button variant="ghost" size="sm" onClick={logout}>
              Salir
            </Button>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
