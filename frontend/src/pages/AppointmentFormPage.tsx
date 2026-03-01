import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { appointmentsApi, customersApi, vehiclesApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  customer: z.string().min(1, "Seleccione cliente"),
  vehicle: z.string().min(1, "Seleccione vehículo"),
  reason: z.string().min(1, "Requerido"),
  starts_at: z.string().min(1, "Requerido"),
  ends_at: z.string().min(1, "Requerido"),
  status: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function AppointmentFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nueva";
  const [customerId, setCustomerId] = useState("");

  const { data: appointment } = useQuery({
    queryKey: ["appointments", id],
    queryFn: () => appointmentsApi.get(id!),
    enabled: isEdit,
  });

  const { data: customersData } = useQuery({
    queryKey: ["customers"],
    queryFn: () => customersApi.list({}),
  });
  const { data: vehiclesData } = useQuery({
    queryKey: ["vehicles", customerId],
    queryFn: () => vehiclesApi.list({ customer: customerId || undefined }),
    enabled: !!customerId,
  });
  const customers = customersData?.results ?? [];
  const vehicles = vehiclesData?.results ?? [];

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? appointmentsApi.update(id!, data) : appointmentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      navigate("/agenda");
    },
  });

  const { register, handleSubmit, formState: { errors }, reset, watch } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: "scheduled" },
  });
  const watchedCustomer = watch("customer");

  useEffect(() => {
    setCustomerId(watchedCustomer || "");
  }, [watchedCustomer]);

  useEffect(() => {
    if (appointment) {
      reset({
        customer: appointment.customer,
        vehicle: appointment.vehicle,
        reason: appointment.reason,
        starts_at: appointment.starts_at.slice(0, 16),
        ends_at: appointment.ends_at.slice(0, 16),
        status: appointment.status,
      });
    }
  }, [appointment, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar cita" : "Nueva cita"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos de la cita</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cliente *</label>
              <select
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                {...register("customer")}
              >
                <option value="">Seleccionar...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.customer && <p className="mt-1 text-sm text-red-600">{errors.customer.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vehículo *</label>
              <select
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                {...register("vehicle")}
              >
                <option value="">Seleccionar...</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.plate} – {v.brand} {v.model}</option>
                ))}
              </select>
              {errors.vehicle && <p className="mt-1 text-sm text-red-600">{errors.vehicle.message}</p>}
            </div>
            <Input label="Motivo *" error={errors.reason?.message} {...register("reason")} />
            <Input label="Inicio *" type="datetime-local" error={errors.starts_at?.message} {...register("starts_at")} />
            <Input label="Fin *" type="datetime-local" error={errors.ends_at?.message} {...register("ends_at")} />
            <div className="flex gap-2">
              <Button type="submit" loading={mutation.isPending}>
                {isEdit ? "Guardar" : "Crear cita"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                Cancelar
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
