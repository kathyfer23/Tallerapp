import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { partsApi, suppliersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  name: z.string().min(1, "Requerido"),
  code: z.string().min(1, "Requerido"),
  stock: z.coerce.number().min(0),
  min_stock: z.coerce.number().min(0),
  purchase_price: z.coerce.number().min(0),
  sale_price: z.coerce.number().min(0),
  supplier: z.string().optional().nullable(),
});

type FormData = z.infer<typeof schema>;

export function PartFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nuevo";

  const { data: part } = useQuery({
    queryKey: ["parts", id],
    queryFn: () => partsApi.get(id!),
    enabled: isEdit,
  });

  const { data: suppliersData } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => suppliersApi.list(),
  });
  const suppliers = suppliersData?.results ?? [];

  const mutation = useMutation({
    mutationFn: (data: FormData) =>
      isEdit ? partsApi.update(id!, data) : partsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parts"] });
      navigate("/repuestos");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      stock: 0,
      min_stock: 0,
      purchase_price: 0,
      sale_price: 0,
      supplier: null,
    },
  });

  useEffect(() => {
    if (part) {
      reset({
        name: part.name,
        code: part.code,
        stock: part.stock,
        min_stock: part.min_stock,
        purchase_price: Number(part.purchase_price),
        sale_price: Number(part.sale_price),
        supplier: part.supplier ?? null,
      });
    }
  }, [part, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar repuesto" : "Nuevo repuesto"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del repuesto</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-md">
            <Input label="Nombre *" error={errors.name?.message} {...register("name")} />
            <Input label="Código *" error={errors.code?.message} {...register("code")} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Stock" type="number" error={errors.stock?.message} {...register("stock")} />
              <Input label="Stock mínimo" type="number" error={errors.min_stock?.message} {...register("min_stock")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Precio compra" type="number" step="0.01" {...register("purchase_price")} />
              <Input label="Precio venta" type="number" step="0.01" error={errors.sale_price?.message} {...register("sale_price")} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Proveedor</label>
              <select
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
                {...register("supplier")}
              >
                <option value="">Ninguno</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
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
