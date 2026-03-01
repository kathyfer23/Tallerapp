import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { ordersApi, ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const statusLabels: Record<string, string> = {
  ingresado: "Ingresado",
  diagnostico: "En diagnóstico",
  esperando_aprobacion: "Esperando aprobación",
  reparacion: "En reparación",
  listo: "Listo",
  entregado: "Entregado",
};

function invalidateOrder(queryClient: ReturnType<typeof useQueryClient>, id: string) {
  queryClient.invalidateQueries({ queryKey: ["orders", id] });
}

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [expectedDate, setExpectedDate] = useState("");
  const [quotationValidUntil, setQuotationValidUntil] = useState("");
  const queryClient = useQueryClient();

  const { data: order, isLoading, error } = useQuery({
    queryKey: ["orders", id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!id,
  });

  const { data: quotation } = useQuery({
    queryKey: ["orders", id, "quotation"],
    queryFn: () => ordersApi.getQuotation(id!),
    enabled: !!id,
    retry: (_, err) => !(err instanceof ApiError && err.status === 404),
  });

  const updateMutation = useMutation({
    mutationFn: (data: { status?: string }) => ordersApi.update(id!, data),
    onSuccess: () => id && invalidateOrder(queryClient, id),
  });
  const enviarCotizacionMutation = useMutation({
    mutationFn: (validUntil?: string) => ordersApi.enviarCotizacion(id!, validUntil),
    onSuccess: () => id && invalidateOrder(queryClient, id),
  });

  function handleEnviarCotizacion(validUntilParam?: string) {
    const phone = order?.customer_detail?.phone;
    if (phone) {
      const digits = phone.replace(/\D/g, "");
      if (digits.length >= 8) {
        window.open(`https://wa.me/${digits}`, "_blank", "noopener,noreferrer");
      }
    }
    enviarCotizacionMutation.mutate(validUntilParam);
    // Descargar el PDF para que puedas adjuntarlo en WhatsApp
    if (id) {
      ordersApi
        .getCotizacionPdfBlob(id)
        .then((blob) => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `cotizacion-${order?.vehicle_detail?.plate ?? id}.pdf`;
          a.click();
          URL.revokeObjectURL(url);
        })
        .catch(() => {});
    }
  }
  const aprobarCotizacionMutation = useMutation({
    mutationFn: () => ordersApi.aprobarCotizacion(id!),
    onSuccess: () => id && invalidateOrder(queryClient, id),
  });
  const marcarListoMutation = useMutation({
    mutationFn: (date?: string) => ordersApi.marcarListo(id!, date),
    onSuccess: () => id && invalidateOrder(queryClient, id),
  });
  const marcarEntregadoMutation = useMutation({
    mutationFn: () => ordersApi.marcarEntregado(id!),
    onSuccess: () => id && invalidateOrder(queryClient, id),
  });
  const [pdfLoading, setPdfLoading] = useState(false);

  async function handleDescargarPdf() {
    if (!id) return;
    setPdfLoading(true);
    try {
      const blob = await ordersApi.getCotizacionPdfBlob(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cotizacion-${order?.vehicle_detail?.plate ?? id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      // error ya mostrado por api
    } finally {
      setPdfLoading(false);
    }
  }

  if (!id) return null;
  if (isLoading) return <p className="text-gray-500">Cargando...</p>;
  if (error || !order) return <p className="text-red-600">Error al cargar la orden.</p>;

  const canChangeStatus = ["ingresado", "diagnostico", "esperando_aprobacion", "reparacion", "listo"].includes(order.status);

  const laborItems = quotation?.labor?.length
    ? quotation.labor.map((l) => ({ description: l.description, price: l.price }))
    : order.services?.map((s) => ({ description: s.description, price: s.price })) ?? [];
  const partsItems = quotation?.parts?.length
    ? quotation.parts.map((p) => ({
        description: p.description,
        quantity: p.quantity,
        unit_price: p.unit_price,
        subtotal: p.quantity * Number(p.unit_price),
      }))
    : order.order_parts?.map((op) => ({
        description: op.part_name ?? op.part_detail?.name ?? "—",
        quantity: op.quantity,
        unit_price: op.unit_price,
        subtotal: op.quantity * Number(op.unit_price),
      })) ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Orden #{String(order.id).slice(0, 8)}</h1>
        <div className="flex flex-wrap gap-2">
          <Link to={`/ordenes/${id}/editar`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          {order.status === "diagnostico" && (
            <>
              <Link to={`/ordenes/${id}/cotizacion`}>
                <Button variant="secondary">Crear / Editar cotización</Button>
              </Link>
              <Button variant="secondary" onClick={handleDescargarPdf} loading={pdfLoading}>
                Generar PDF
              </Button>
              <div className="flex items-end gap-2">
                <Input
                  type="date"
                  label="Validez"
                  value={quotationValidUntil}
                  onChange={(e) => setQuotationValidUntil(e.target.value)}
                  className="w-40"
                />
                <Button
                  onClick={() => handleEnviarCotizacion(quotationValidUntil || undefined)}
                  loading={enviarCotizacionMutation.isPending}
                >
                  Enviar cotización
                </Button>
              </div>
            </>
          )}
          {order.status === "esperando_aprobacion" && (
            <>
              <Button
                onClick={() => aprobarCotizacionMutation.mutate()}
                loading={aprobarCotizacionMutation.isPending}
              >
                Cliente aprobó
              </Button>
              <Button variant="secondary" onClick={handleDescargarPdf} loading={pdfLoading}>
                Generar PDF
              </Button>
            </>
          )}
          {order.status === "reparacion" && (
            <>
              <div className="flex items-end gap-2">
                <Input
                  type="date"
                  label="Fecha de entrega"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-40"
                />
                  <Button
                  onClick={() => marcarListoMutation.mutate(expectedDate || undefined)}
                  loading={marcarListoMutation.isPending}
                >
                  Marcar listo
                </Button>
              </div>
            </>
          )}
          {order.status === "listo" && (
            <Button
              onClick={() => marcarEntregadoMutation.mutate()}
              loading={marcarEntregadoMutation.isPending}
            >
              Marcar entregado
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-gray-500 dark:text-gray-400">Estado:</span>
            {canChangeStatus ? (
              <select
                value={order.status}
                onChange={(e) => updateMutation.mutate({ status: e.target.value })}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              >
                {Object.entries(statusLabels).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            ) : (
              <span className="font-medium">{statusLabels[order.status] ?? order.status}</span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            Cliente: <Link to={`/clientes/${order.customer}`} className="text-primary-600 hover:underline dark:text-primary-400">{order.customer_detail?.name}</Link>
            {" · "}
            Vehículo: <Link to={`/vehiculos/${order.vehicle}`} className="text-primary-600 hover:underline dark:text-primary-400">{order.vehicle_detail?.plate}</Link>
            {order.assigned_mechanic_detail && (
              <> · Mecánico: {order.assigned_mechanic_detail.name}</>
            )}
          </p>
        </CardHeader>
        <CardBody className="space-y-4">
          <div>
            <h3 className="font-medium text-gray-700 dark:text-gray-300">Problema reportado</h3>
            <p className="mt-1">{order.problem_description}</p>
          </div>
          {order.diagnosis && (
            <div>
              <h3 className="font-medium text-gray-700 dark:text-gray-300">Diagnóstico</h3>
              <p className="mt-1 whitespace-pre-wrap">{order.diagnosis}</p>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Servicios realizados (mano de obra)</h2>
          {quotation?.labor?.length ? (
            <span className="text-xs text-gray-500">Desde cotización</span>
          ) : null}
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {laborItems.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Descripción</th>
                  <th className="text-right px-4 py-3">Precio</th>
                </tr>
              </thead>
              <tbody>
                {laborItems.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="px-4 py-3">{item.description}</td>
                    <td className="px-4 py-3 text-right">${Number(item.price).toLocaleString("es")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-gray-500">Sin servicios registrados. Agregue mano de obra en la cotización.</p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Repuestos (cotización)</h2>
          {quotation?.parts?.length ? (
            <span className="text-xs text-gray-500">Desde cotización</span>
          ) : null}
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {partsItems.length ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Descripción</th>
                  <th className="text-right px-4 py-3">Cantidad</th>
                  <th className="text-right px-4 py-3">P. unit.</th>
                  <th className="text-right px-4 py-3">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {partsItems.map((item, idx) => (
                  <tr key={idx} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="px-4 py-3">{item.description}</td>
                    <td className="px-4 py-3 text-right">{item.quantity}</td>
                    <td className="px-4 py-3 text-right">${Number(item.unit_price).toLocaleString("es")}</td>
                    <td className="px-4 py-3 text-right">${item.subtotal.toLocaleString("es")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-4 text-gray-500">Sin repuestos. Agregue repuestos en la cotización.</p>
          )}
        </CardBody>
      </Card>

      {order.attachments?.length ? (
        <Card>
          <CardHeader>
            <h2 className="font-semibold">Fotos / adjuntos</h2>
          </CardHeader>
          <CardBody className="flex flex-wrap gap-2">
            {order.attachments.map((a) => (
              <a
                key={a.id}
                href={a.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline dark:text-primary-400"
              >
                {a.filename || "Archivo"}
              </a>
            ))}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
