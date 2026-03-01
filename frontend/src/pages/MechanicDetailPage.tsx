import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useNavigate } from "react-router-dom";
import { usersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";

export function MechanicDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: mechanic, isLoading, error } = useQuery({
    queryKey: ["mechanics", id],
    queryFn: () => usersApi.getMechanic(id!),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => usersApi.deleteMechanic(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["mechanics"] });
      navigate("/mecanicos");
    },
  });

  if (!id) return null;
  if (isLoading) return <p className="text-gray-500">Cargando...</p>;
  if (error || !mechanic) return <p className="text-red-600">Error al cargar el mecánico.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{mechanic.name || mechanic.email}</h1>
        <div className="flex gap-2">
          <Link to={`/mecanicos/${id}/editar`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          <Button
            variant="danger"
            onClick={() => window.confirm("¿Eliminar este mecánico?") && deleteMutation.mutate()}
            loading={deleteMutation.isPending}
          >
            Eliminar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del mecánico</h2>
        </CardHeader>
        <CardBody className="grid gap-2 sm:grid-cols-2">
          <p><span className="text-gray-500 dark:text-gray-400">Nombre:</span> {mechanic.name || "—"}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Email:</span> {mechanic.email}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Rol:</span> Mecánico</p>
        </CardBody>
      </Card>
    </div>
  );
}
