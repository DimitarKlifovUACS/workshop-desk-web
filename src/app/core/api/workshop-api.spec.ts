import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { WorkshopApi } from './workshop-api';

describe('WorkshopApi', () => {
  let api: WorkshopApi;
  let http: HttpTestingController;
  const base = environment.apiUrl;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(WorkshopApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // fails the test if a request was made that the test did not expect

  it('sends search and paging parameters, but leaves out empty ones', () => {
    api.getVehicles({ search: 'bmw', page: 1, size: 20 }).subscribe();
    http.expectOne(`${base}/vehicles?search=bmw&page=1&size=20`).flush({});

    api.getVehicles({ search: '' }).subscribe();
    http.expectOne(`${base}/vehicles`).flush({});
  });

  it('asks the board endpoint for work items of open orders by default', () => {
    api.getBoardWorkItems().subscribe();
    const request = http.expectOne(`${base}/work-items?orderStatus=OPEN`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
  });

  it('changes a work item status with PATCH and a JSON body', () => {
    api.changeWorkItemStatus(7, 'IN_PROGRESS').subscribe();
    const request = http.expectOne(`${base}/work-items/7/status`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({ status: 'IN_PROGRESS' });
    request.flush({});
  });

  it('completes an order with PATCH', () => {
    api.completeOrder(4).subscribe();
    const request = http.expectOne(`${base}/orders/4/complete`);
    expect(request.request.method).toBe('PATCH');
    request.flush({});
  });
});
