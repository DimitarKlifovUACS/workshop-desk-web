import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  NewPart,
  NewVehicle,
  NewWorkItem,
  OrderStatus,
  Page,
  Part,
  RevenueMonth,
  ServiceOrder,
  Vehicle,
  WorkItem,
  WorkItemStatus,
} from '../models';

export interface VehicleQuery {
  search?: string;
  page?: number; // starts at 0
  size?: number;
  sort?: string; // e.g. "licensePlate,asc"
}

/**
 * Every call to the Workshop API, in one place. Pages and stores use these methods and never build URLs themselves.
 * The access token is added by the auth interceptor, not here.
 */
@Injectable({ providedIn: 'root' })
export class WorkshopApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // ---- Vehicles ----

  getVehicles(query: VehicleQuery = {}): Observable<Page<Vehicle>> {
    return this.http.get<Page<Vehicle>>(`${this.baseUrl}/vehicles`, { params: toParams({ ...query }) });
  }

  getVehicle(id: number): Observable<Vehicle> {
    return this.http.get<Vehicle>(`${this.baseUrl}/vehicles/${id}`);
  }

  createVehicle(vehicle: NewVehicle): Observable<Vehicle> {
    return this.http.post<Vehicle>(`${this.baseUrl}/vehicles`, vehicle);
  }

  deleteVehicle(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/vehicles/${id}`);
  }

  // ---- Service orders ----

  getVehicleOrders(vehicleId: number): Observable<ServiceOrder[]> {
    return this.http.get<ServiceOrder[]>(`${this.baseUrl}/vehicles/${vehicleId}/orders`);
  }

  openOrder(vehicleId: number): Observable<ServiceOrder> {
    return this.http.post<ServiceOrder>(`${this.baseUrl}/vehicles/${vehicleId}/orders`, null);
  }

  getOrders(status?: OrderStatus): Observable<ServiceOrder[]> {
    return this.http.get<ServiceOrder[]>(`${this.baseUrl}/orders`, { params: toParams({ status }) });
  }

  getOrder(id: number): Observable<ServiceOrder> {
    return this.http.get<ServiceOrder>(`${this.baseUrl}/orders/${id}`);
  }

  /** Fails with 409 while any work item is not DONE, or when the order is already completed. */
  completeOrder(id: number): Observable<ServiceOrder> {
    return this.http.patch<ServiceOrder>(`${this.baseUrl}/orders/${id}/complete`, null);
  }

  deleteOrder(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/orders/${id}`);
  }

  // ---- Work items ----

  getOrderWorkItems(orderId: number): Observable<WorkItem[]> {
    return this.http.get<WorkItem[]>(`${this.baseUrl}/orders/${orderId}/work-items`);
  }

  addWorkItem(orderId: number, workItem: NewWorkItem): Observable<WorkItem> {
    return this.http.post<WorkItem>(`${this.baseUrl}/orders/${orderId}/work-items`, workItem);
  }

  /** Cards for the workshop board: work items of all orders with this status. */
  getBoardWorkItems(orderStatus: OrderStatus = 'OPEN'): Observable<WorkItem[]> {
    return this.http.get<WorkItem[]>(`${this.baseUrl}/work-items`, { params: toParams({ orderStatus }) });
  }

  changeWorkItemStatus(id: number, status: WorkItemStatus): Observable<WorkItem> {
    return this.http.patch<WorkItem>(`${this.baseUrl}/work-items/${id}/status`, { status });
  }

  deleteWorkItem(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/work-items/${id}`);
  }

  // ---- Parts ----

  getOrderParts(orderId: number): Observable<Part[]> {
    return this.http.get<Part[]>(`${this.baseUrl}/orders/${orderId}/parts`);
  }

  addPart(orderId: number, part: NewPart): Observable<Part> {
    return this.http.post<Part>(`${this.baseUrl}/orders/${orderId}/parts`, part);
  }

  deletePart(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/parts/${id}`);
  }

  // ---- Reports ----

  getRevenueByMonth(): Observable<RevenueMonth[]> {
    return this.http.get<RevenueMonth[]>(`${this.baseUrl}/reports/revenue-by-month`);
  }
}

/** Builds query parameters, leaving out empty values (so "?search=" is never sent). */
function toParams(values: Record<string, string | number | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
