import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { suppliersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";

export function SupplierListPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => suppliersApi.list(),
  });

  const suppliers = data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Proveedores</h1>
        <Link to="/proveedores/nuevo">
          <Button>Nuevo proveedor</Button>
        </Link>
      </div>

      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando...</div>
          ) : suppliers.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No hay proveedores. Agregue uno desde «Nuevo proveedor».</div>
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
                      <Link to={`/proveedores/${s.id}/editar`} className="ml-2">
                        <Button variant="ghost" size="sm">Editar</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
