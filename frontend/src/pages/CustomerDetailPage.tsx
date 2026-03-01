import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate, Link } from "react-router-dom";
import { customersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: customer, isLoading, error } = useQuery({
    queryKey: ["customers", id],
    queryFn: () => customersApi.get(id!),
    enabled: !!id && id !== "nuevo",
  });

  const deleteMutation = useMutation({
    mutationFn: () => customersApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      navigate("/clientes");
    },
  });

  if (!id || id === "nuevo") return null;
  if (isLoading) return <p className="text-gray-500">Cargando...</p>;
  if (error || !customer) return <p className="text-red-600">Error al cargar el cliente.</p>;

  const cust = "last_orders" in customer ? customer : { ...customer, vehicles: [], last_orders: [] };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{cust.name}</h1>
        <div className="flex gap-2">
          <Link to={`/clientes/${id}/editar`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          <Button
            variant="danger"
            onClick={() => window.confirm("¿Eliminar este cliente?") && deleteMutation.mutate()}
            loading={deleteMutation.isPending}
          >
            Eliminar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos</h2>
        </CardHeader>
        <CardBody className="grid gap-2 sm:grid-cols-2">
          <p><span className="text-gray-500 dark:text-gray-400">Teléfono:</span> {cust.phone || "—"}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Email:</span> {cust.email || "—"}</p>
          <p className="sm:col-span-2"><span className="text-gray-500 dark:text-gray-400">Dirección:</span> {cust.address || "—"}</p>
          {cust.notes && (
            <p className="sm:col-span-2"><span className="text-gray-500 dark:text-gray-400">Notas:</span> {cust.notes}</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-semibold">Vehículos</h2>
          <Link to={`/vehiculos/nuevo?customer=${id}`}>
            <Button size="sm">Agregar vehículo</Button>
          </Link>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {cust.vehicles?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Placa</th>
                  <th className="text-left px-4 py-3">Marca / Modelo</th>
                  <th className="text-left px-4 py-3">Año</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cust.vehicles.map((v: { id: string; plate: string; brand: string; model: string; year: number }) => (
                  <tr key={v.id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="px-4 py-3">{v.plate}</td>
                    <td className="px-4 py-3">{v.brand} {v.model}</td>
                    <td className="px-4 py-3">{v.year}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/vehiculos/${v.id}`}>
                        <Button variant="ghost" size="sm">Ver</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-gray-500">Sin vehículos registrados.</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Últimas órdenes</h2>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {cust.last_orders?.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Vehículo</th>
                  <th className="text-left px-4 py-3">Estado</th>
                  <th className="text-left px-4 py-3">Fecha</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cust.last_orders.slice(0, 10).map((o: { id: string; vehicle_detail?: { plate: string }; status: string; created_at: string }) => (
                  <tr key={o.id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="px-4 py-3">{o.vehicle_detail?.plate ?? "—"}</td>
                    <td className="px-4 py-3">{o.status}</td>
                    <td className="px-4 py-3">{new Date(o.created_at).toLocaleDateString("es")}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/ordenes/${o.id}`}>
                        <Button variant="ghost" size="sm">Ver orden</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-gray-500">Sin órdenes.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
