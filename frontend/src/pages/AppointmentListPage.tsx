import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { appointmentsApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";

function getWeekRange() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff, 0, 0, 0, 0);
  const nextMonday = new Date(monday);
  nextMonday.setDate(nextMonday.getDate() + 7);
  return {
    date_from: monday.toISOString().slice(0, 10),
    date_to: nextMonday.toISOString().slice(0, 10),
  };
}

export function AppointmentListPage() {
  const { date_from, date_to } = getWeekRange();

  const { data, isLoading } = useQuery({
    queryKey: ["appointments", date_from, date_to],
    queryFn: () => appointmentsApi.list({ date_from, date_to }),
  });

  const appointments = data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Agenda</h1>
        <Link to="/agenda/nueva">
          <Button>Nueva cita</Button>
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
                  <th className="text-left px-4 py-3">Fecha / Hora</th>
                  <th className="text-left px-4 py-3">Cliente</th>
                  <th className="text-left px-4 py-3">Vehículo</th>
                  <th className="text-left px-4 py-3">Motivo</th>
                  <th className="text-left px-4 py-3">Estado</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No hay citas esta semana.
                    </td>
                  </tr>
                ) : (
                  appointments.map((a) => (
                    <tr
                      key={a.id}
                      className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30"
                    >
                      <td className="px-4 py-3">
                        {new Date(a.starts_at).toLocaleString("es", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="px-4 py-3">{a.customer_detail?.name ?? "—"}</td>
                      <td className="px-4 py-3">{a.vehicle_detail?.plate ?? "—"}</td>
                      <td className="px-4 py-3">{a.reason}</td>
                      <td className="px-4 py-3">{a.status}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/agenda/${a.id}/editar`}>
                          <Button variant="ghost" size="sm">Editar</Button>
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
