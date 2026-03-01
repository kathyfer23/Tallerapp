import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { usersApi, suppliersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";

type Tab = "mechanics" | "suppliers";

export function DirectoryPage() {
  const [tab, setTab] = useState<Tab>("mechanics");

  const { data: mechanics, isLoading: loadingM } = useQuery({
    queryKey: ["mechanics"],
    queryFn: () => usersApi.mechanics(),
  });

  const { data: suppliersData, isLoading: loadingS } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => suppliersApi.list(),
  });
  const suppliers = suppliersData?.results ?? [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Directorio</h1>

      <div className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={() => setTab("mechanics")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "mechanics"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400"
          }`}
        >
          Mecánicos
        </button>
        <button
          type="button"
          onClick={() => setTab("suppliers")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "suppliers"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400"
              : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400"
          }`}
        >
          Proveedores
        </button>
      </div>

      {tab === "mechanics" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h2 className="font-semibold">Mecánicos</h2>
            <Link to="/mecanicos">
              <Button variant="ghost" size="sm">Ver lista completa · Ingreso</Button>
            </Link>
          </CardHeader>
          <CardBody className="p-0 overflow-x-auto">
            {loadingM ? (
              <div className="p-8 text-center text-gray-500">Cargando...</div>
            ) : !mechanics?.length ? (
              <p className="p-4 text-gray-500">No hay mecánicos registrados.</p>
            ) : (
              <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Nombre</th>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
                <tbody>
                  {mechanics.map((m) => (
                    <tr key={m.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3">{m.name || m.email}</td>
                      <td className="px-4 py-3">{m.email}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/mecanicos/${m.id}`}>
                          <Button variant="ghost" size="sm">Ver</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}

      {tab === "suppliers" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <h2 className="font-semibold">Proveedores</h2>
            <Link to="/proveedores">
              <Button variant="ghost" size="sm">Ver lista completa · Ingreso</Button>
            </Link>
          </CardHeader>
          <CardBody className="p-0 overflow-x-auto">
            {loadingS ? (
              <div className="p-8 text-center text-gray-500">Cargando...</div>
            ) : suppliers.length === 0 ? (
              <p className="p-4 text-gray-500">No hay proveedores. <Link to="/proveedores/nuevo" className="text-primary-600 hover:underline dark:text-primary-400">Agregar proveedor</Link>.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left px-4 py-3">Nombre</th>
                    <th className="text-left px-4 py-3">Teléfono</th>
                    <th className="text-left px-4 py-3">Email</th>
                    <th className="text-right px-4 py-3">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((s) => (
                    <tr key={s.id} className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30">
                      <td className="px-4 py-3">{s.name}</td>
                      <td className="px-4 py-3">{s.phone || "—"}</td>
                      <td className="px-4 py-3">{s.email || "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/proveedores/${s.id}`}>
                          <Button variant="ghost" size="sm">Ver</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
