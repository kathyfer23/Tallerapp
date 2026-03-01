import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link, useNavigate } from "react-router-dom";
import { suppliersApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody, CardHeader } from "@/components/Card";

export function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: supplier, isLoading, error } = useQuery({
    queryKey: ["suppliers", id],
    queryFn: () => suppliersApi.get(id!),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => suppliersApi.delete(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      navigate("/proveedores");
    },
  });

  if (!id) return null;
  if (isLoading) return <p className="text-gray-500">Cargando...</p>;
  if (error || !supplier) return <p className="text-red-600">Error al cargar el proveedor.</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{supplier.name}</h1>
        <div className="flex gap-2">
          <Link to={`/proveedores/${id}/editar`}>
            <Button variant="secondary">Editar</Button>
          </Link>
          <Button
            variant="danger"
            onClick={() => window.confirm("¿Eliminar este proveedor?") && deleteMutation.mutate()}
            loading={deleteMutation.isPending}
          >
            Eliminar
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-semibold">Datos del proveedor</h2>
        </CardHeader>
        <CardBody className="grid gap-2 sm:grid-cols-2">
          <p><span className="text-gray-500 dark:text-gray-400">Nombre:</span> {supplier.name}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Teléfono:</span> {supplier.phone || "—"}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Email:</span> {supplier.email || "—"}</p>
          <p><span className="text-gray-500 dark:text-gray-400">Creado:</span> {new Date(supplier.created_at).toLocaleDateString("es")}</p>
        </CardBody>
      </Card>
    </div>
  );
}
