import { Component, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { VehiclesStore } from '../../features/vehicles/vehicles.store';
import { PageState } from '../../shared/page-state/page-state';

/** /vehicles — searchable, paged list of all vehicles. Each plate links to the vehicle's detail page. */
@Component({
  selector: 'app-vehicles',
  imports: [
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    PageState,
  ],
  templateUrl: './vehicles.html',
  styleUrl: './vehicles.scss',
})
export class Vehicles {
  protected readonly store = inject(VehiclesStore);
  protected readonly columns = ['licensePlate', 'owner', 'vehicle', 'year'];

  protected onSearch(event: Event): void {
    this.store.setSearch((event.target as HTMLInputElement).value);
  }

  protected onPage(event: PageEvent): void {
    this.store.setPage(event.pageIndex, event.pageSize);
  }
}
