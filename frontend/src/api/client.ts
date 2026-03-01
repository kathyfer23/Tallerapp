const API_BASE = "/api/v1";

function getToken(): string | null {
  return localStorage.getItem("access");
}

export async function api<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (res.status === 401) {
    const refreshed = await refreshToken();
    if (refreshed) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${getToken()}`;
      const retry = await fetch(`${API_BASE}${path}`, { ...options, headers });
      if (!retry.ok) throw new ApiError(retry.status, await retry.text());
      return retry.json();
    }
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.href = "/login";
    throw new Error("Sesión expirada");
  }
  if (!res.ok) throw new ApiError(res.status, await res.text());
  if (res.status === 204) return undefined as T;
  return res.json();
}

async function refreshToken(): Promise<boolean> {
  const refresh = localStorage.getItem("refresh");
  if (!refresh) return false;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem("access", data.access);
    if (data.refresh) localStorage.setItem("refresh", data.refresh);
    return true;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(public status: number, body: string) {
    super(body);
    this.name = "ApiError";
  }
}

export const authApi = {
  login: (email: string, password: string) =>
    api<{ access: string; refresh: string; user: User }>("/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => api<User>("/auth/me/"),
};

export const customersApi = {
  list: (params?: { search?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    return api<Paginated<Customer>>(`/customers/?${q}`);
  },
  get: (id: string) => api<CustomerDetail>(`/customers/${id}/`),
  create: (data: CustomerForm) =>
    api<Customer>("/customers/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<CustomerForm>) =>
    api<Customer>(`/customers/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/customers/${id}/`, { method: "DELETE" }),
};

export const vehiclesApi = {
  list: (params?: { customer?: string }) => {
    const q = new URLSearchParams();
    if (params?.customer) q.set("customer", params.customer);
    return api<Paginated<Vehicle>>(`/vehicles/?${q}`);
  },
  get: (id: string) => api<Vehicle>(`/vehicles/${id}/`),
  create: (data: VehicleForm) =>
    api<Vehicle>("/vehicles/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<VehicleForm>) =>
    api<Vehicle>(`/vehicles/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/vehicles/${id}/`, { method: "DELETE" }),
};

export const ordersApi = {
  list: (params?: { status?: string; vehicle?: string; mechanic?: string; date_from?: string; date_to?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.vehicle) q.set("vehicle", params.vehicle);
    if (params?.mechanic) q.set("mechanic", params.mechanic);
    if (params?.date_from) q.set("date_from", params.date_from);
    if (params?.date_to) q.set("date_to", params.date_to);
    return api<Paginated<Order>>(`/orders/?${q}`);
  },
  get: (id: string) => api<Order>(`/orders/${id}/`),
  create: (data: OrderForm) =>
    api<Order>("/orders/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<OrderForm>) =>
    api<Order>(`/orders/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  addPart: (orderId: string, data: { part?: string; part_name?: string; quantity: number; unit_price?: number }) =>
    api<OrderPart[]>(`/orders/${orderId}/parts/`, { method: "POST", body: JSON.stringify(data) }),
  addAttachment: (orderId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    const token = getToken();
    return fetch(`${API_BASE}/orders/${orderId}/attachments/`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    }).then((r) => {
      if (!r.ok) throw new ApiError(r.status, "Error subiendo archivo");
      return r.json();
    });
  },
  enviarCotizacion: (orderId: string, validUntil?: string) =>
    api<Order>(`/orders/${orderId}/enviar-cotizacion/`, {
      method: "POST",
      body: JSON.stringify(validUntil ? { valid_until: validUntil } : {}),
    }),
  aprobarCotizacion: (orderId: string) =>
    api<Order>(`/orders/${orderId}/aprobar-cotizacion/`, { method: "POST" }),
  marcarListo: (orderId: string, expectedDate?: string) =>
    api<Order>(`/orders/${orderId}/marcar-listo/`, {
      method: "POST",
      body: JSON.stringify(expectedDate ? { expected_date: expectedDate } : {}),
    }),
  marcarEntregado: (orderId: string) =>
    api<Order>(`/orders/${orderId}/marcar-entregado/`, { method: "POST" }),
  getCotizacionPdfBlob: async (orderId: string): Promise<Blob> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/orders/${orderId}/cotizacion.pdf/`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new ApiError(res.status, await res.text());
    return res.blob();
  },
  // Módulo cotización (crear/editar líneas; el PDF se genera desde esta cotización)
  getQuotation: (orderId: string) =>
    api<Quotation>(`/orders/${orderId}/cotizacion/`),
  createQuotation: (orderId: string, validUntil?: string) =>
    api<Quotation>(`/orders/${orderId}/cotizacion/`, {
      method: "POST",
      body: JSON.stringify(validUntil ? { valid_until: validUntil } : {}),
    }),
  updateQuotation: (orderId: string, data: { valid_until?: string }) =>
    api<Quotation>(`/orders/${orderId}/cotizacion/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  addQuotationPart: (orderId: string, data: QuotationPartForm) =>
    api<QuotationPartLine>(`/orders/${orderId}/cotizacion/repuestos/`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  removeQuotationPart: (orderId: string, partId: string) =>
    api<void>(`/orders/${orderId}/cotizacion/repuestos/${partId}/`, { method: "DELETE" }),
  addQuotationLabor: (orderId: string, data: QuotationLaborForm) =>
    api<QuotationLaborLine>(`/orders/${orderId}/cotizacion/mano-obra/`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  removeQuotationLabor: (orderId: string, laborId: string) =>
    api<void>(`/orders/${orderId}/cotizacion/mano-obra/${laborId}/`, { method: "DELETE" }),
};

export const partsApi = {
  list: (params?: { below_min?: string }) => {
    const q = new URLSearchParams();
    if (params?.below_min === "true") q.set("below_min", "true");
    return api<Paginated<Part>>(`/parts/?${q}`);
  },
  get: (id: string) => api<Part>(`/parts/${id}/`),
  create: (data: PartForm) =>
    api<Part>("/parts/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<PartForm>) =>
    api<Part>(`/parts/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/parts/${id}/`, { method: "DELETE" }),
};

export const appointmentsApi = {
  list: (params?: { date_from?: string; date_to?: string }) => {
    const q = new URLSearchParams();
    if (params?.date_from) q.set("date_from", params.date_from);
    if (params?.date_to) q.set("date_to", params.date_to);
    return api<Paginated<Appointment>>(`/appointments/?${q}`);
  },
  get: (id: string) => api<Appointment>(`/appointments/${id}/`),
  create: (data: AppointmentForm) =>
    api<Appointment>("/appointments/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<AppointmentForm>) =>
    api<Appointment>(`/appointments/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/appointments/${id}/`, { method: "DELETE" }),
};

export const suppliersApi = {
  list: () => api<Paginated<Supplier>>("/suppliers/"),
  get: (id: string) => api<Supplier>(`/suppliers/${id}/`),
  create: (data: SupplierForm) =>
    api<Supplier>("/suppliers/", { method: "POST", body: JSON.stringify(data) }),
  update: (id: string, data: Partial<SupplierForm>) =>
    api<Supplier>(`/suppliers/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: string) =>
    api<void>(`/suppliers/${id}/`, { method: "DELETE" }),
};

export interface MechanicForm {
  email: string;
  name: string;
  password?: string;
}

export const usersApi = {
  mechanics: async (): Promise<User[]> => {
    const data = await api<Paginated<User> | User[]>("/users/mechanics/");
    return Array.isArray(data) ? data : (data?.results ?? []);
  },
  getMechanic: (id: string) => api<User>(`/users/mechanics/${id}/`),
  createMechanic: (data: MechanicForm) =>
    api<User>("/users/mechanics/", { method: "POST", body: JSON.stringify(data) }),
  updateMechanic: (id: string, data: Partial<MechanicForm>) =>
    api<User>(`/users/mechanics/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteMechanic: (id: string) =>
    api<void>(`/users/mechanics/${id}/`, { method: "DELETE" }),
};

export const dashboardApi = {
  summary: () => api<DashboardSummary>("/dashboard/summary/"),
};

// Types
export interface Paginated<T> {
  results: T[];
  count?: number;
  next?: string | null;
  previous?: string | null;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: "admin" | "mechanic";
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
}

export interface CustomerDetail extends Customer {
  vehicles: Vehicle[];
  last_orders: Order[];
}

export interface CustomerForm {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface Vehicle {
  id: string;
  customer: string;
  customer_detail?: Customer;
  brand: string;
  model: string;
  year: number;
  plate: string;
  vin: string;
  mileage: number;
  created_at: string;
}

export interface VehicleForm {
  customer: string;
  brand: string;
  model: string;
  year: number;
  plate: string;
  vin?: string;
  mileage?: number;
}

export type OrderStatus =
  | "ingresado"
  | "diagnostico"
  | "esperando_aprobacion"
  | "reparacion"
  | "listo"
  | "entregado";

export interface OrderService {
  id: string;
  description: string;
  price: string;
}

export interface OrderPart {
  id: string;
  part?: string;
  part_detail?: Part;
  part_name: string;
  quantity: number;
  unit_price: string;
}

export interface OrderAttachment {
  id: string;
  file_url?: string;
  filename: string;
}

export interface Order {
  id: string;
  customer: string;
  customer_detail?: Customer;
  vehicle: string;
  vehicle_detail?: Vehicle;
  assigned_mechanic?: string | null;
  assigned_mechanic_detail?: User | null;
  problem_description: string;
  diagnosis: string;
  status: OrderStatus;
  expected_date: string | null;
  delivered_at: string | null;
  quotation_sent_at: string | null;
  quotation_approved_at: string | null;
  quotation_valid_until: string | null;
  created_at: string;
  services: OrderService[];
  order_parts: OrderPart[];
  attachments: OrderAttachment[];
}

export interface OrderForm {
  customer: string;
  vehicle: string;
  assigned_mechanic?: string | null;
  problem_description: string;
  diagnosis?: string;
  status?: OrderStatus;
  expected_date?: string | null;
  services?: { description: string; price: number }[];
}

export interface QuotationPartLine {
  id: string;
  quantity: number;
  description: string;
  unit_price: string;
  subtotal?: string;
}

export interface QuotationLaborLine {
  id: string;
  quantity: number;
  description: string;
  price: string;
}

export interface Quotation {
  id: string;
  order: string;
  valid_until: string | null;
  created_at: string;
  updated_at: string;
  parts: QuotationPartLine[];
  labor: QuotationLaborLine[];
}

export interface QuotationPartForm {
  quantity: number;
  description: string;
  unit_price: number;
}

export interface QuotationLaborForm {
  quantity: number;
  description: string;
  price: number;
}

export interface Part {
  id: string;
  name: string;
  code: string;
  stock: number;
  min_stock: number;
  purchase_price: string;
  sale_price: string;
  supplier?: string | null;
  supplier_detail?: Supplier | null;
  is_low_stock?: boolean;
  created_at: string;
}

export interface PartForm {
  name: string;
  code: string;
  stock?: number;
  min_stock?: number;
  purchase_price?: number;
  sale_price?: number;
  supplier?: string | null;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string;
  email: string;
  created_at: string;
}

export interface SupplierForm {
  name: string;
  phone?: string;
  email?: string;
}

export interface Appointment {
  id: string;
  customer: string;
  customer_detail?: Customer;
  vehicle: string;
  vehicle_detail?: Vehicle;
  reason: string;
  starts_at: string;
  ends_at: string;
  status: string;
  created_at: string;
}

export interface AppointmentForm {
  customer: string;
  vehicle: string;
  reason: string;
  starts_at: string;
  ends_at: string;
  status?: string;
}

export interface DashboardSummary {
  orders_in_progress: number;
  orders_today: number;
  low_stock_count: number;
  estimated_income_month: number;
  recent_orders: {
    id: string;
    status: string;
    problem_description: string;
    created_at: string | null;
    customer_name: string | null;
    vehicle_plate: string | null;
    mechanic_name: string | null;
  }[];
}
