import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { partsApi } from "@/api/client";
import { Button } from "@/components/Button";
import { Card, CardBody } from "@/components/Card";

export function PartListPage() {
  const [searchParams] = useSearchParams();
  const belowMin = searchParams.get("below_min") === "true";

  const { data, isLoading } = useQuery({
    queryKey: ["parts", belowMin],
    queryFn: () => partsApi.list({ below_min: belowMin ? "true" : undefined }),
  });

  const parts = data?.results ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">Inventario de repuestos</h1>
        <div className="flex gap-2">
          <Link to={belowMin ? "/repuestos" : "/repuestos?below_min=true"}>
            <Button variant="secondary">
              {belowMin ? "Ver todos" : "Solo bajo stock"}
            </Button>
          </Link>
          <Link to="/repuestos/nuevo">
            <Button>Nuevo repuesto</Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardBody className="p-0 overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-gray-500">Cargando...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left px-4 py-3">Nombre</th>
                  <th className="text-left px-4 py-3">Código</th>
                  <th className="text-right px-4 py-3">Stock</th>
                  <th className="text-right px-4 py-3 hidden md:table-cell">Mín.</th>
                  <th className="text-right px-4 py-3">P. venta</th>
                  <th className="text-left px-4 py-3 hidden md:table-cell">Proveedor</th>
                  <th className="text-right px-4 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {parts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                      No hay repuestos.
                    </td>
                  </tr>
                ) : (
                  parts.map((p) => (
                    <tr
                      key={p.id}
                      className={`border-b border-gray-100 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/30 ${p.is_low_stock ? "bg-red-50/50 dark:bg-red-900/10" : ""}`}
                    >
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3">{p.code}</td>
                      <td className="px-4 py-3 text-right">
                        {p.stock}
                        {p.is_low_stock && (
                          <span className="ml-1 text-red-600 dark:text-red-400" title="Bajo stock">
                            ⚠
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right hidden md:table-cell">{p.min_stock}</td>
                      <td className="px-4 py-3 text-right">${Number(p.sale_price).toLocaleString("es")}</td>
                      <td className="px-4 py-3 hidden md:table-cell">{p.supplier_detail?.name ?? "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <Link to={`/repuestos/${p.id}/editar`}>
                          <Button variant="ghost" size="sm">Editar</Button>
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
