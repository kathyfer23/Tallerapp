import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ordersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";

const statusLabels: Record<string, string> = {
  ingresado: "Ingresado",
  diagnostico: "En diagnóstico",
  esperando_aprobacion: "Esperando aprobación",
  reparacion: "En reparación",
  listo: "Listo",
  entregado: "Entregado",
};

export function OrderListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const vehicle = searchParams.get("vehicle") || "";
  const dateFrom = searchParams.get("date_from") || "";
  const dateTo = searchParams.get("date_to") || "";

  const { data, isLoading } = useQuery({
    queryKey: ["orders", status, vehicle, dateFrom, dateTo],
    queryFn: () =>
      ordersApi.list({
        status: status || undefined,
        vehicle: vehicle || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      }),
  });

  const orders = data?.results ?? [];

  function setFilter(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  }

  function clearVehicleFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete("vehicle");
    setSearchParams(next);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Órdenes de trabajo</h1>
        <Link to="/ordenes/nueva">
          <Button>Nueva orden</Button>
        </Link>
      </div>

      <Card>
        <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex flex-wrap items-center gap-3">
          <label className="text-sm text-gray-500 dark:text-gray-400 shrink-0">Estado</label>
          <select
            value={status}
            onChange={(e) => setFilter("status", e.target.value)}
            className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 w-36"
          >
            <option value="">Todos</option>
            {Object.entries(statusLabels).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <label className="text-sm text-gray-500 dark:text-gray-400 shrink-0 ml-2">Desde</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setFilter("date_from", e.target.value)}
            className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 w-36"
          />
          <label className="text-sm text-gray-500 dark:text-gray-400 shrink-0">Hasta</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setFilter("date_to", e.target.value)}
            className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 w-36"
          />
          {vehicle && (
            <span className="inline-flex items-center gap-1 rounded bg-primary-100 px-2 py-1 text-xs dark:bg-primary-900/40">
              Vehículo filtrado
              <button type="button" onClick={clearVehicleFilter} className="text-primary-600 hover:underline dark:text-primary-400">
                Quitar
              </button>
            </span>
          )}
        </div>
        <CardBody className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Cliente</th>
                  <th className="text-left px-4 py-3">Vehículo</th>
                  <th className="text-left px-4 py-3">Estado</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Mecánico</th>
                  <th className="text-left px-4 py-3">Fecha</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                      No hay órdenes.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr
                      key={o.id}
                      className="border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30"
                    >
                      <td className="px-4 py-3">{o.customer_detail?.name ?? "—"}</td>
                      <td className="px-4 py-3">{o.vehicle_detail?.plate ?? "—"}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs dark:bg-gray-600">
                          {statusLabels[o.status] ?? o.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        {o.assigned_mechanic_detail?.name ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {new Date(o.created_at).toLocaleDateString("es")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/ordenes/${o.id}`}>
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
