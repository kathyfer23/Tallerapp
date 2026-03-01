import { useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { vehiclesApi, customersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  customer: z.string().min(1, "Seleccione un cliente"),
  brand: z.string().min(1, "Requerido"),
  model: z.string().min(1, "Requerido"),
  year: z.coerce.number().min(1900).max(2100),
  plate: z.string().min(1, "Requerido"),
  vin: z.string().optional(),
  mileage: z.coerce.number().min(0).optional(),
});

type FormData = z.infer<typeof schema>;

export function VehicleFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const defaultCustomer = searchParams.get("customer");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nuevo";

  const { data: vehicle } = useQuery({
    queryKey: ["vehicles", id],
    queryFn: () => vehiclesApi.get(id!),
    enabled: isEdit,
  });

  const { data: customersData } = useQuery({
    queryKey: ["customers"],
    queryFn: () => customersApi.list({}),
  });
  const customers = customersData?.results ?? [];

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? vehiclesApi.update(id!, data) : vehiclesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      navigate(isEdit ? `/vehiculos/${id}` : "/vehiculos");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { customer: defaultCustomer || "", mileage: 0 },
  });

  useEffect(() => {
    if (vehicle) {
      reset({
        customer: vehicle.customer,
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        plate: vehicle.plate,
        vin: vehicle.vin || "",
        mileage: vehicle.mileage ?? 0,
      });
    } else if (defaultCustomer) {
      reset((prev) => ({ ...prev, customer: defaultCustomer }));
    }
  }, [vehicle, defaultCustomer, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar vehículo" : "Nuevo vehículo"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del vehículo</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Cliente *
              </label>
              <select
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                {...register("customer")}
              >
                <option value="">Seleccionar...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {errors.customer && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.customer.message}</p>
              )}
            </div>
            <Input label="Marca *" error={errors.brand?.message} {...register("brand")} />
            <Input label="Modelo *" error={errors.model?.message} {...register("model")} />
            <Input label="Año *" type="number" error={errors.year?.message} {...register("year")} />
            <Input label="Placa *" error={errors.plate?.message} {...register("plate")} />
            <Input label="VIN" {...register("vin")} />
            <Input label="Kilometraje" type="number" {...register("mileage")} />
            <div className="flex gap-2">
              <Button type="submit" loading={mutation.isPending}>
                {isEdit ? "Guardar" : "Crear"}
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
