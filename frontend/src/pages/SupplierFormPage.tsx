import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { suppliersApi, SupplierForm } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  phone: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
});

type FormData = z.infer<typeof schema>;

export function SupplierFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nuevo";

  const { data: supplier } = useQuery({
    queryKey: ["suppliers", id],
    queryFn: () => suppliersApi.get(id!),
    enabled: !!id && isEdit,
  });

  const mutation = useMutation({
    mutationFn: (data: SupplierForm) =>
      isEdit ? suppliersApi.update(id!, data) : suppliersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      navigate(isEdit ? `/proveedores/${id}` : "/proveedores");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", email: "" },
  });

  useEffect(() => {
    if (supplier) {
      reset({ name: supplier.name, phone: supplier.phone || "", email: supplier.email || "" });
    }
  }, [supplier, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar proveedor" : "Nuevo proveedor"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-xl">
            <Input label="Nombre *" {...register("name")} error={errors.name?.message} />
            <Input label="Teléfono" {...register("phone")} error={errors.phone?.message} />
            <Input label="Email" type="email" {...register("email")} error={errors.email?.message} />
            <div className="flex gap-2">
              <Button type="submit" loading={mutation.isPending}>
                {isEdit ? "Guardar" : "Crear proveedor"}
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
