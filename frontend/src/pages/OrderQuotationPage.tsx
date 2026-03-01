import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "react-router-dom";
import { ordersApi, usersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";
import { ApiError } from "@/api/client";

export function OrderQuotationPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [validUntil, setValidUntil] = useState("");
  const [newPart, setNewPart] = useState({ description: "", quantity: 1, unit_price: 0 });
  const [newLabor, setNewLabor] = useState({ description: "", quantity: 1, price: 0 });
  const [pdfLoading, setPdfLoading] = useState(false);

  const { data: order, isLoading: orderLoading, error: orderError } = useQuery({
    queryKey: ["orders", id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!id,
  });

  const { data: mechanicsList = [] } = useQuery({
    queryKey: ["mechanics"],
    queryFn: () => usersApi.mechanics(),
  });

  const updateOrderMutation = useMutation({
    mutationFn: (data: { assigned_mechanic?: string | null }) => ordersApi.update(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
  });

  const {
    data: quotation,
    isLoading: quotationLoading,
    error: quotationError,
    refetch: refetchQuotation,
  } = useQuery({
    queryKey: ["orders", id, "quotation"],
    queryFn: () => ordersApi.getQuotation(id!),
    enabled: !!id,
    retry: (_, error) => !(error instanceof ApiError && error.status === 404),
  });

  const createQuotationMutation = useMutation({
    mutationFn: () => ordersApi.createQuotation(id!, validUntil || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const updateQuotationMutation = useMutation({
    mutationFn: (data: { valid_until?: string }) => ordersApi.updateQuotation(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const addPartMutation = useMutation({
    mutationFn: (data: { quantity: number; description: string; unit_price: number }) =>
      ordersApi.addQuotationPart(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const removePartMutation = useMutation({
    mutationFn: (partId: string) => ordersApi.removeQuotationPart(id!, partId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const addLaborMutation = useMutation({
    mutationFn: (data: { quantity: number; description: string; price: number }) =>
      ordersApi.addQuotationLabor(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const removeLaborMutation = useMutation({
    mutationFn: (laborId: string) => ordersApi.removeQuotationLabor(id!, laborId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id, "quotation"] });
      refetchQuotation();
    },
  });

  const enviarCotizacionMutation = useMutation({
    mutationFn: (validUntilParam?: string) => ordersApi.enviarCotizacion(id!, validUntilParam),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders", id] });
    },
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

  const noQuotation = quotationError instanceof ApiError && quotationError.status === 404;
  const hasQuotation = !!quotation && !noQuotation;

  if (!id) return null;
  if (orderLoading || !order) return <p className="text-gray-500">Cargando orden...</p>;
  if (orderError) return <p className="text-red-600">Error al cargar la orden.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Cotización – Orden #{String(order.id).slice(0, 8)}</h1>
          <p className="text-sm text-gray-500 mt-1">
            Cliente: {order.customer_detail?.name} · Vehículo: {order.vehicle_detail?.plate}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <label className="text-sm text-gray-500">Mecánico asignado:</label>
            <select
              value={order.assigned_mechanic ?? ""}
              onChange={(e) =>
                updateOrderMutation.mutate({
                  assigned_mechanic: e.target.value || null,
                })
              }
              className="rounded border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
            >
              <option value="">Ninguno</option>
              {mechanicsList.map((m) => (
                <option key={m.id} value={m.id}>{m.name || m.email}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/ordenes/${id}`}>
            <Button variant="secondary">Volver a la orden</Button>
          </Link>
          {hasQuotation && (
            <>
              <Button variant="secondary" onClick={handleDescargarPdf} loading={pdfLoading}>
                Generar PDF
              </Button>
              {order.status === "diagnostico" && (
                <Button
                  onClick={() =>
                    handleEnviarCotizacion(quotation?.valid_until ?? (validUntil || undefined))
                  }
                  loading={enviarCotizacionMutation.isPending}
                >
                  Enviar cotización
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {quotationLoading && !hasQuotation && !noQuotation && (
        <p className="text-gray-500">Comprobando cotización...</p>
      )}

      {noQuotation && (
        <Card>
          <CardBody>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Esta orden aún no tiene cotización. Créela para agregar repuestos y mano de obra y generar el PDF.
            </p>
            <div className="flex flex-wrap items-end gap-4">
              <Input
                type="date"
                label="Validez (opcional)"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-48"
              />
              <Button
                onClick={() => createQuotationMutation.mutate()}
                loading={createQuotationMutation.isPending}
              >
                Crear cotización
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      {hasQuotation && quotation && (
        <>
          <Card>
            <CardHeader>
              <h2 className="font-semibold">Datos de la cotización</h2>
            </CardHeader>
            <CardBody className="flex flex-wrap items-end gap-4">
              <Input
                type="date"
                label="Válido hasta"
                value={quotation.valid_until ? quotation.valid_until.slice(0, 10) : validUntil}
                onChange={(e) => {
                  const v = e.target.value;
                  setValidUntil(v);
                  updateQuotationMutation.mutate({ valid_until: v || undefined });
                }}
                className="w-48"
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold">Repuestos</h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                <Input
                  label="Descripción"
                  value={newPart.description}
                  onChange={(e) => setNewPart((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Ej. Filtro de aceite"
                  className="sm:col-span-5"
                />
                <Input
                  type="number"
                  min={1}
                  label="Cant."
                  value={newPart.quantity}
                  onChange={(e) => setNewPart((p) => ({ ...p, quantity: parseInt(e.target.value, 10) || 1 }))}
                  className="sm:col-span-2"
                />
                <Input
                  type="number"
                  min={0}
                  step={0.01}
                  label="P. unit."
                  value={newPart.unit_price || ""}
                  onChange={(e) =>
                    setNewPart((p) => ({ ...p, unit_price: parseFloat(e.target.value) || 0 }))
                  }
                  className="sm:col-span-2"
                />
                <Button
                  className="sm:col-span-3"
                  onClick={() => {
                    if (!newPart.description.trim()) return;
                    addPartMutation.mutate({
                      description: newPart.description.trim(),
                      quantity: newPart.quantity,
                      unit_price: newPart.unit_price,
                    });
                    setNewPart({ description: "", quantity: 1, unit_price: 0 });
                  }}
                  loading={addPartMutation.isPending}
                >
                  Agregar repuesto
                </Button>
              </div>
              {quotation.parts?.length ? (
                <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800">
                      <th className="text-left px-4 py-2">Descripción</th>
                      <th className="text-right px-4 py-2">Cant.</th>
                      <th className="text-right px-4 py-2">P. unit.</th>
                      <th className="text-right px-4 py-2">Subtotal</th>
                      <th className="w-20" />
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.parts.map((p) => (
                      <tr key={p.id} className="border-t border-gray-200 dark:border-gray-700">
                        <td className="px-4 py-2">{p.description}</td>
                        <td className="px-4 py-2 text-right">{p.quantity}</td>
                        <td className="px-4 py-2 text-right">
                          ${Number(p.unit_price).toLocaleString("es")}
                        </td>
                        <td className="px-4 py-2 text-right">
                          ${(p.quantity * Number(p.unit_price)).toLocaleString("es")}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() => removePartMutation.mutate(p.id)}
                            className="text-red-600 hover:underline text-xs"
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-gray-500 text-sm">Sin repuestos. Agregue líneas arriba.</p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold">Mano de obra</h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                <Input
                  label="Descripción"
                  value={newLabor.description}
                  onChange={(e) => setNewLabor((l) => ({ ...l, description: e.target.value }))}
                  placeholder="Ej. Cambio de aceite"
                  className="sm:col-span-5"
                />
                <Input
                  type="number"
                  min={1}
                  label="Cant."
                  value={newLabor.quantity}
                  onChange={(e) =>
                    setNewLabor((l) => ({ ...l, quantity: parseInt(e.target.value, 10) || 1 }))
                  }
                  className="sm:col-span-2"
                />
                <Input
                  type="number"
                  min={0}
                  step={0.01}
                  label="Precio"
                  value={newLabor.price || ""}
                  onChange={(e) =>
                    setNewLabor((l) => ({ ...l, price: parseFloat(e.target.value) || 0 }))
                  }
                  className="sm:col-span-2"
                />
                <Button
                  className="sm:col-span-3"
                  onClick={() => {
                    if (!newLabor.description.trim()) return;
                    addLaborMutation.mutate({
                      description: newLabor.description.trim(),
                      quantity: newLabor.quantity,
                      price: newLabor.price,
                    });
                    setNewLabor({ description: "", quantity: 1, price: 0 });
                  }}
                  loading={addLaborMutation.isPending}
                >
                  Agregar mano de obra
                </Button>
              </div>
              {quotation.labor?.length ? (
                <table className="w-full text-sm border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800">
                      <th className="text-left px-4 py-2">Descripción</th>
                      <th className="text-right px-4 py-2">Cant.</th>
                      <th className="text-right px-4 py-2">Precio</th>
                      <th className="w-20" />
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.labor.map((l) => (
                      <tr key={l.id} className="border-t border-gray-200 dark:border-gray-700">
                        <td className="px-4 py-2">{l.description}</td>
                        <td className="px-4 py-2 text-right">{l.quantity}</td>
                        <td className="px-4 py-2 text-right">
                          ${Number(l.price).toLocaleString("es")}
                        </td>
                        <td className="px-2 py-2">
                          <button
                            type="button"
                            onClick={() => removeLaborMutation.mutate(l.id)}
                            className="text-red-600 hover:underline text-xs"
                          >
                            Quitar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="text-gray-500 text-sm">Sin mano de obra. Agregue líneas arriba.</p>
              )}
            </CardBody>
          </Card>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={handleDescargarPdf} loading={pdfLoading}>
              Generar PDF
            </Button>
            {order.status === "diagnostico" && (
              <Button
                onClick={() =>
                  handleEnviarCotizacion(quotation.valid_until ?? (validUntil || undefined))
                }
                loading={enviarCotizacionMutation.isPending}
              >
                Enviar cotización al cliente
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
