import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { usersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";

export function MechanicListPage() {
  const { data: mechanics = [], isLoading } = useQuery({
    queryKey: ["mechanics"],
    queryFn: () => usersApi.mechanics(),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Mecánicos</h1>
        <Link to="/mecanicos/nuevo">
          <Button>Nuevo mecánico</Button>
        </Link>
      </div>

      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando...</div>
          ) : mechanics.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No hay mecánicos. Agregue uno desde «Nuevo mecánico».</div>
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
                      <Link to={`/mecanicos/${m.id}/editar`} className="ml-2">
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
