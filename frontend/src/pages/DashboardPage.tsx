import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { dashboardApi } from "@/api/client";
import { Card, CardBody, CardHeader } from "@/components/Card";

const statusLabels: Record<string, string> = {
  ingresado: "Ingresado",
  diagnostico: "En diagnóstico",
  esperando_aprobacion: "Esperando aprobación",
  reparacion: "En reparación",
  listo: "Listo",
  entregado: "Entregado",
};

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", "summary"],
    queryFn: () => dashboardApi.summary(),
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse h-24 bg-gray-100 dark:bg-gray-700" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <p className="text-red-600 dark:text-red-400">
        No se pudo cargar el resumen.
      </p>
    );
  }

  const kpis = [
    { label: "En proceso", value: data.orders_in_progress, to: "/ordenes?status=ingresado" },
    { label: "Órdenes hoy", value: data.orders_today, to: "/ordenes" },
    { label: "Stock bajo", value: data.low_stock_count, to: "/repuestos?below_min=true" },
    {
      label: "Ingresos del mes",
      value: `$${data.estimated_income_month.toLocaleString("es")}`,
      to: "/ordenes",
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, to }) => (
          <Link key={label} to={to}>
            <Card className="hover:shadow-md transition-shadow">
              <CardBody>
                <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
                <p className="text-2xl font-semibold mt-1">{value}</p>
              </CardBody>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Últimas órdenes</h2>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left px-4 py-3">Cliente</th>
                <th className="text-left px-4 py-3">Vehículo</th>
                <th className="text-left px-4 py-3">Estado</th>
                <th className="text-left px-4 py-3">Fecha</th>
                <th className="text-left px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.recent_orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">
                    No hay órdenes recientes
                  </td>
                </tr>
              ) : (
                data.recent_orders.map((o) => (
                  <tr
                    key={o.id}
                    className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30"
                  >
                    <td className="px-4 py-3">{o.customer_name ?? "—"}</td>
                    <td className="px-4 py-3">{o.vehicle_plate ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs dark:bg-gray-600">
                        {statusLabels[o.status] ?? o.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {o.created_at
                        ? new Date(o.created_at).toLocaleDateString("es")
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/ordenes/${o.id}`}
                        className="text-primary-600 hover:underline dark:text-primary-400"
                      >
                        Ver
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
