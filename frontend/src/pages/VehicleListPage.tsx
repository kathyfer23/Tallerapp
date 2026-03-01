import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { vehiclesApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";

export function VehicleListPage() {
  const [searchParams] = useSearchParams();
  const customerId = searchParams.get("customer");

  const { data, isLoading } = useQuery({
    queryKey: ["vehicles", customerId],
    queryFn: () => vehiclesApi.list({ customer: customerId || undefined }),
  });

  const vehicles = data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Vehículos</h1>
        <Link to="/vehiculos/nuevo">
          <Button>Nuevo vehículo</Button>
        </Link>
      </div>

      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Placa</th>
                  <th className="text-left px-4 py-3">Marca / Modelo</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Año</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Cliente</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No hay vehículos.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr
                      key={v.id}
                      className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30"
                    >
                      <td className="px-4 py-3 font-medium">{v.plate}</td>
                      <td className="px-4 py-3">{v.brand} {v.model}</td>
                      <td className="px-4 py-3 hidden md:table-cell">{v.year}</td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {v.customer_detail?.name ? (
                          <Link to={`/clientes/${v.customer}`} className="text-primary-600 hover:underline dark:text-primary-400">
                            {v.customer_detail.name}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/vehiculos/${v.id}`}>
                          <Button variant="ghost" size="sm">Ver</Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
