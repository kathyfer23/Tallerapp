import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { customersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  name: z.string().min(1, "Requerido"),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  address: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export function CustomerFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nuevo";

  const { data: customer } = useQuery({
    queryKey: ["customers", id],
    queryFn: () => customersApi.get(id!),
    enabled: isEdit,
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? customersApi.update(id!, data) : customersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      navigate(isEdit ? `/clientes/${id}` : "/clientes");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (customer) {
      reset({
        name: customer.name,
        phone: customer.phone || "",
        email: customer.email || "",
        address: customer.address || "",
        notes: customer.notes || "",
      });
    }
  }, [customer, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar cliente" : "Nuevo cliente"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del cliente</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-md">
            <Input label="Nombre *" error={errors.name?.message} {...register("name")} />
            <Input label="Teléfono" {...register("phone")} />
            <Input label="Email" type="email" error={errors.email?.message} {...register("email")} />
            <Input label="Dirección" {...register("address")} />
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Notas
              </label>
              <textarea
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                rows={3}
                {...register("notes")}
              />
            </div>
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
