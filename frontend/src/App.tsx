import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { authApi } from "@/api/client";
import { MainLayout } from "@/layouts/MainLayout";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { CustomerListPage } from "@/pages/CustomerListPage";
import { CustomerDetailPage } from "@/pages/CustomerDetailPage";
import { CustomerFormPage } from "@/pages/CustomerFormPage";
import { VehicleListPage } from "@/pages/VehicleListPage";
import { VehicleDetailPage } from "@/pages/VehicleDetailPage";
import { VehicleFormPage } from "@/pages/VehicleFormPage";
import { OrderListPage } from "@/pages/OrderListPage";
import { OrderDetailPage } from "@/pages/OrderDetailPage";
import { OrderQuotationPage } from "@/pages/OrderQuotationPage";
import { OrderFormPage } from "@/pages/OrderFormPage";
import { PartListPage } from "@/pages/PartListPage";
import { PartFormPage } from "@/pages/PartFormPage";
import { AppointmentListPage } from "@/pages/AppointmentListPage";
import { AppointmentFormPage } from "@/pages/AppointmentFormPage";
import { DirectoryPage } from "@/pages/DirectoryPage";
import { MechanicListPage } from "@/pages/MechanicListPage";
import { MechanicDetailPage } from "@/pages/MechanicDetailPage";
import { MechanicFormPage } from "@/pages/MechanicFormPage";
import { SupplierListPage } from "@/pages/SupplierListPage";
import { SupplierDetailPage } from "@/pages/SupplierDetailPage";
import { SupplierFormPage } from "@/pages/SupplierFormPage";

function AuthLoader() {
  const setUser = useAuthStore((s) => s.setUser);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    const token = localStorage.getItem("access");
    if (!token) return;
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
      });
  }, [setUser]);

  if (user) return null;
  if (localStorage.getItem("access")) return <div className="min-h-screen flex items-center justify-center">Cargando...</div>;
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthLoader />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<MainLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="clientes" element={<CustomerListPage />} />
          <Route path="clientes/nuevo" element={<CustomerFormPage />} />
          <Route path="clientes/:id" element={<CustomerDetailPage />} />
          <Route path="clientes/:id/editar" element={<CustomerFormPage />} />
          <Route path="vehiculos" element={<VehicleListPage />} />
          <Route path="vehiculos/nuevo" element={<VehicleFormPage />} />
          <Route path="vehiculos/:id" element={<VehicleDetailPage />} />
          <Route path="vehiculos/:id/editar" element={<VehicleFormPage />} />
          <Route path="ordenes" element={<OrderListPage />} />
          <Route path="ordenes/nueva" element={<OrderFormPage />} />
          <Route path="ordenes/:id" element={<OrderDetailPage />} />
          <Route path="ordenes/:id/cotizacion" element={<OrderQuotationPage />} />
          <Route path="ordenes/:id/editar" element={<OrderFormPage />} />
          <Route path="repuestos" element={<PartListPage />} />
          <Route path="repuestos/nuevo" element={<PartFormPage />} />
          <Route path="repuestos/:id/editar" element={<PartFormPage />} />
          <Route path="agenda" element={<AppointmentListPage />} />
          <Route path="agenda/nueva" element={<AppointmentFormPage />} />
          <Route path="agenda/:id/editar" element={<AppointmentFormPage />} />
          <Route path="directorio" element={<DirectoryPage />} />
          <Route path="mecanicos" element={<MechanicListPage />} />
          <Route path="mecanicos/nuevo" element={<MechanicFormPage />} />
          <Route path="mecanicos/:id" element={<MechanicDetailPage />} />
          <Route path="mecanicos/:id/editar" element={<MechanicFormPage />} />
          <Route path="proveedores" element={<SupplierListPage />} />
          <Route path="proveedores/nuevo" element={<SupplierFormPage />} />
          <Route path="proveedores/:id" element={<SupplierDetailPage />} />
          <Route path="proveedores/:id/editar" element={<SupplierFormPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
