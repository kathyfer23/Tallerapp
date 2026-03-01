import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { usersApi, MechanicForm } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";

const schema = z.object({
  email: z.string().email("Email inválido"),
  name: z.string().min(1, "Nombre requerido"),
  password: z.string().optional().or(z.literal("")),
}).refine(
  (data, ctx) => {
    if (data.password !== undefined && data.password !== "" && data.password.length < 6) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Mínimo 6 caracteres", path: ["password"] });
      return false;
    }
    return true;
  },
  { path: ["password"] }
);

type FormData = z.infer<typeof schema>;

export function MechanicFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEdit = id && id !== "nuevo";

  const { data: mechanic } = useQuery({
    queryKey: ["mechanics", id],
    queryFn: () => usersApi.getMechanic(id!),
    enabled: !!id && isEdit,
  });

  const mutation = useMutation({
    mutationFn: (data: FormData) => {
      const payload: MechanicForm = { email: data.email, name: data.name };
      if (data.password) payload.password = data.password;
      if (!isEdit && !payload.password) {
        return Promise.reject(new Error("La contraseña es obligatoria al crear"));
      }
      return isEdit ? usersApi.updateMechanic(id!, payload) : usersApi.createMechanic(payload as MechanicForm & { password: string });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mechanics"] });
      navigate(isEdit ? `/mecanicos/${id}` : "/mecanicos");
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", name: "", password: "" },
  });

  useEffect(() => {
    if (mechanic) {
      reset({ email: mechanic.email, name: mechanic.name || "", password: "" });
    }
  }, [mechanic, reset]);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{isEdit ? "Editar mecánico" : "Nuevo mecánico"}</h1>
      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos</h2>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit((data) => mutation.mutate(data))} className="space-y-4 max-w-xl">
            <Input
              label="Nombre *"
              {...register("name")}
              error={errors.name?.message}
            />
            <Input
              label="Email *"
              type="email"
              {...register("email")}
              error={errors.email?.message}
              disabled={isEdit}
            />
            <Input
              label={isEdit ? "Nueva contraseña (dejar en blanco para no cambiar)" : "Contraseña *"}
              type="password"
              {...register("password")}
              error={errors.password?.message}
            />
            <div className="flex gap-2">
              <Button type="submit" loading={mutation.isPending}>
                {isEdit ? "Guardar" : "Crear mecánico"}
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
