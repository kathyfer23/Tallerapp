import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ordersApi, customersApi, vehiclesApi, usersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  customer: z.string().min(1, "Seleccione cliente"),
  vehicle: z.string().min(1, "Seleccione vehículo"),
  assigned_mechanic: z.string().optional().nullable(),
  problem_description: z.string().min(1, "Requerido"),
  diagnosis: z.string().optional(),
  status: z.enum(["ingresado", "diagnostico", "esperando_aprobacion", "reparacion", "listo", "entregado"]).optional(),
  expected_date: z.string().optional().nullable(),
});

type FormData = z.infer<typeof schema>;

export function OrderFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const preselectedVehicle = searchParams.get("vehicle");
  const preselectedCustomer = searchParams.get("customer");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nueva";

  const { data: order } = useQuery({
    queryKey: ["orders", id],
    queryFn: () => ordersApi.get(id!),
    enabled: !!(id && id !== "nueva" && id !== "editar"),
  });

  const { data: customersData } = useQuery({
    queryKey: ["customers"],
    queryFn: () => customersApi.list({}),
  });
  const { data: mechanicsList = [] } = useQuery({
    queryKey: ["mechanics"],
    queryFn: () => usersApi.mechanics(),
  });
  const customers = customersData?.results ?? [];

  const [customerId, setCustomerId] = useState<string>(preselectedCustomer || "");
  const { data: vehiclesData } = useQuery({
    queryKey: ["vehicles", customerId],
    queryFn: () => vehiclesApi.list({ customer: customerId || undefined }),
    enabled: !!customerId,
  });
  const vehicles = vehiclesData?.results ?? [];

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? ordersApi.update(id!, data) : ordersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      navigate(isEdit ? `/ordenes/${id}` : "/ordenes");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      status: "ingresado",
      customer: preselectedCustomer || "",
      vehicle: preselectedVehicle || "",
      assigned_mechanic: null,
    },
  });

  const watchedCustomer = watch("customer");

  useEffect(() => {
    setCustomerId(watchedCustomer || "");
  }, [watchedCustomer]);

  useEffect(() => {
    if (order) {
      reset({
        customer: order.customer,
        vehicle: order.vehicle,
        assigned_mechanic: order.assigned_mechanic ?? null,
        problem_description: order.problem_description,
        diagnosis: order.diagnosis || "",
        status: order.status,
        expected_date: order.expected_date || null,
      });
    }
  }, [order, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar orden" : "Nueva orden"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos de la orden</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-xl">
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
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Mecánico asignado</label>
              <select
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                {...register("assigned_mechanic")}
              >
                <option value="">Ninguno</option>
                {mechanicsList.map((m) => (
                  <option key={m.id} value={m.id}>{m.name || m.email}</option>
                ))}
              </select>
            </div>
            <Input
              label="Descripción del problema *"
              error={errors.problem_description?.message}
              {...register("problem_description")}
            />
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Diagnóstico</label>
              <textarea
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                rows={3}
                {...register("diagnosis")}
              />
            </div>
            <Input label="Fecha esperada" type="date" {...register("expected_date")} />
            <div className="flex gap-2">
              <Button type="submit" loading={mutation.isPending}>
                {isEdit ? "Guardar" : "Crear orden"}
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
