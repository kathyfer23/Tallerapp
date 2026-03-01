import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate, Link } from "react-router-dom";
import { vehiclesApi, ordersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { ApiError } from "@/api/client";

const statusLabels: Record<string, string> = {
  ingresado: "Ingresado",
  diagnostico: "En diagnóstico",
  esperando_aprobacion: "Esperando aprobación",
  reparacion: "En reparación",
  listo: "Listo",
  entregado: "Entregado",
};

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const { data: vehicle, isLoading, error } = useQuery({
    queryKey: ["vehicles", id],
    queryFn: () => vehiclesApi.get(id!),
    enabled: !!id && id !== "nuevo",
  });

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["orders", "vehicle", id],
    queryFn: () => ordersApi.list({ vehicle: id! }),
    enabled: !!id && id !== "nuevo",
  });

  const orders = ordersData?.results ?? [];
  const firstOrderId = orders[0]?.id ?? null;
  const orderIdToShow = selectedOrderId ?? firstOrderId;

  const { data: orderDetail } = useQuery({
    queryKey: ["orders", orderIdToShow],
    queryFn: () => ordersApi.get(orderIdToShow!),
    enabled: !!orderIdToShow,
  });

  const { data: quotation } = useQuery({
    queryKey: ["orders", orderIdToShow, "quotation"],
    queryFn: () => ordersApi.getQuotation(orderIdToShow!),
    enabled: !!orderIdToShow,
    retry: (_, err) => !(err instanceof ApiError && err.status === 404),
  });

  const deleteMutation = useMutation({
    mutationFn: () => vehiclesApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      navigate("/vehiculos");
    },
  });

  if (!id || id === "nuevo") return null;
  if (isLoading) return <p className="text-gray-500">Cargando...</p>;
  if (error || !vehicle) return <p className="text-red-600">Error al cargar el vehículo.</p>;

  const laborItems: { description: string; price: string }[] = quotation?.labor?.length
    ? quotation.labor.map((l) => ({ description: l.description, price: l.price }))
    : orderDetail?.services?.map((s) => ({ description: s.description, price: s.price })) ?? [];
  const partsItems: { description: string; quantity: number; unit_price: string; subtotal: number }[] =
    quotation?.parts?.length
      ? quotation.parts.map((p) => ({
          description: p.description,
          quantity: p.quantity,
          unit_price: p.unit_price,
          subtotal: p.quantity * Number(p.unit_price),
        }))
      : orderDetail?.order_parts?.map((op) => ({
          description: op.part_name ?? op.part_detail?.name ?? "—",
          quantity: op.quantity,
          unit_price: op.unit_price,
          subtotal: op.quantity * Number(op.unit_price),
        })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{vehicle.brand} {vehicle.model} ({vehicle.plate})</h1>
        <div className="flex gap-2">
          <Link to={`/vehiculos/${id}/editar`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          <Button
            variant="danger"
            onClick={() => window.confirm("¿Eliminar este vehículo?") && deleteMutation.mutate()}
            loading={deleteMutation.isPending}
          >
            Eliminar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del vehículo</h2>
        </CardHeader>
        <CardBody className="grid gap-2 sm:grid-cols-2">
          <p><span className="text-gray-500 dark:text-gray-400">Placa:</span> {vehicle.plate}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Marca:</span> {vehicle.brand}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Modelo:</span> {vehicle.model}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Año:</span> {vehicle.year}</p>
          <p><span className="text-gray-500 dark:text-gray-400">VIN:</span> {vehicle.vin || "—"}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Kilometraje:</span> {vehicle.mileage?.toLocaleString() ?? "—"}</p>
          <p className="sm:col-span-2">
            <span className="text-gray-500 dark:text-gray-400">Cliente:</span>{" "}
            <Link to={`/clientes/${vehicle.customer}`} className="text-primary-600 hover:underline dark:text-primary-400">
              {vehicle.customer_detail?.name ?? vehicle.customer}
            </Link>
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Órdenes de este vehículo</h2>
          <div className="flex items-center gap-2">
            <Link to={`/ordenes?vehicle=${id}`}>
              <Button variant="ghost" size="sm">Ver todas (lista)</Button>
            </Link>
            <Link to={`/ordenes/nueva?vehicle=${id}&customer=${vehicle.customer}`}>
              <Button size="sm">Nueva orden</Button>
            </Link>
          </div>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {ordersLoading ? (
            <div className="p-6 text-center text-gray-500">Cargando órdenes...</div>
          ) : orders.length === 0 ? (
            <div className="p-6 text-center text-gray-500">No hay órdenes para este vehículo.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Estado</th>
                  <th className="text-left px-4 py-3">Fecha</th>
                  <th className="text-left px-4 py-3">Mecánico</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className={`border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 ${orderIdToShow === o.id ? "bg-primary-50 dark:bg-primary-900/20" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs dark:bg-gray-600">
                        {statusLabels[o.status] ?? o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">{new Date(o.created_at).toLocaleDateString("es")}</td>
                    <td className="px-4 py-3">{o.assigned_mechanic_detail?.name ?? "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedOrderId(o.id)}
                      >
                        Ver
                      </Button>
                      <Link to={`/ordenes/${o.id}`} className="ml-2 inline-block">
                        <Button variant="ghost" size="sm">Abrir</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {orderIdToShow && (orderDetail || quotation) && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Servicios realizados (mano de obra)</h2>
              {orderDetail && (
                <span className="text-xs text-gray-500">
                  Orden #{String(orderDetail.id).slice(0, 8)}
                </span>
              )}
            </CardHeader>
            <CardBody className="p-0 overflow-x-auto">
              {laborItems.length === 0 ? (
                <p className="p-4 text-gray-500 text-sm">Sin mano de obra.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-2">Descripción</th>
                      <th className="text-right px-4 py-2">Precio</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laborItems.map((item, idx) => (
                      <tr key={idx} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="px-4 py-2">{item.description}</td>
                        <td className="px-4 py-2 text-right">${Number(item.price).toLocaleString("es")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Repuestos (cotización)</h2>
              {orderDetail && (
                <span className="text-xs text-gray-500">
                  Orden #{String(orderDetail.id).slice(0, 8)}
                </span>
              )}
            </CardHeader>
            <CardBody className="p-0 overflow-x-auto">
              {partsItems.length === 0 ? (
                <p className="p-4 text-gray-500 text-sm">Sin repuestos.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="text-left px-4 py-2">Descripción</th>
                      <th className="text-right px-4 py-2">Cant.</th>
                      <th className="text-right px-4 py-2">P. unit.</th>
                      <th className="text-right px-4 py-2">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partsItems.map((item, idx) => (
                      <tr key={idx} className="border-b border-gray-100 dark:border-gray-700/50">
                        <td className="px-4 py-2">{item.description}</td>
                        <td className="px-4 py-2 text-right">{item.quantity}</td>
                        <td className="px-4 py-2 text-right">${Number(item.unit_price).toLocaleString("es")}</td>
                        <td className="px-4 py-2 text-right">${item.subtotal.toLocaleString("es")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
