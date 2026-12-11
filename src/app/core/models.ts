// TypeScript types for the data the Workshop API sends and receives.
// They mirror the backend's JSON exactly (see "Endpoints" in CLAUDE.md).

/** One page of a list, as returned by GET /vehicles. */
export interface Page<T> {
  content: T[];
  page: number; // starts at 0
  size: number;
  totalElements: number;
  totalPages: number;
}

// ---- Vehicles ----

export interface Vehicle {
  id: number;
  licensePlate: string;
  ownerName: string;
  make: string;
  model: string;
  year: number;
  old: boolean; // built before 2020
}

/** Body of POST /vehicles. */
export type NewVehicle = Omit<Vehicle, 'id' | 'old'>;

// ---- Service orders ----

export type OrderStatus = 'OPEN' | 'COMPLETED';

export interface ServiceOrder {
  id: number;
  status: OrderStatus;
  createdAt: string; // ISO date-time, e.g. "2026-11-25T09:44:05.817"
  completedAt: string | null;
  vehicleId: number;
  licensePlate: string;
}

// ---- Work items ----

export type WorkItemStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface WorkItem {
  id: number;
  description: string;
  estimatedHours: number;
  mechanicName: string;
  status: WorkItemStatus;
  orderId: number;
  licensePlate: string;
}

/** Body of POST /orders/{orderId}/work-items. */
export type NewWorkItem = Pick<WorkItem, 'description' | 'estimatedHours' | 'mechanicName'>;

// ---- Parts ----

export interface Part {
  id: number;
  name: string;
  quantity: number;
  unitPrice: number;
}

/** Body of POST /orders/{orderId}/parts. */
export type NewPart = Omit<Part, 'id'>;

// ---- Reports ----

export interface RevenueMonth {
  month: number; // 1-12
  year: number;
  totalRevenue: number;
}

// ---- Errors ----

/** Every error from the API ("problem details", RFC 9457). */
export interface ProblemDetail {
  type?: string;
  title?: string;
  status: number;
  detail?: string;
  instance?: string;
  fieldErrors?: Record<string, string>; // only for validation errors (400)
}
