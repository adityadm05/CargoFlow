import { DialogFocus } from '../../shared/dialog';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Container, Page, Port } from '../../models/models';
import { Loading, Status } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-inventory',
  imports: [DialogFocus, ReactiveFormsModule, RouterLink, Status, Loading, Icon],
  template: `
    <div class="page-heading">
      <div>
        <h1>Container inventory</h1>
        <p>Owned and partner containers across the network.</p>
      </div>
      <button class="primary" (click)="showForm.set(true)"><cf-icon name="plus" /> Add container</button>
    </div>
    <form class="filters" [formGroup]="filters" (ngSubmit)="page = 1; load()">
      <label class="search-field"
        ><cf-icon name="search" /><input
          formControlName="search"
          placeholder="Search container number"
          aria-label="Search containers"
      /></label>
      <select formControlName="status" aria-label="Container status">
        <option value="">All statuses</option>
        @for (s of statuses; track s) {
          <option [value]="s">{{ s }}</option>
        }</select
      ><select formControlName="port" aria-label="Location">
        <option value="">All locations</option>
        @for (p of ports(); track p.id) {
          <option [value]="p.id">{{ p.name }}</option>
        }</select
      ><button>Apply filters</button>
    </form>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else if (data(); as d) {
      <section class="panel">
        <div class="panel-heading">
          <h2>
            Equipment inventory <span class="count">{{ d.total }}</span>
          </h2>
          <span class="muted">Allocation is managed through shipments</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Container</th>
                <th>Type</th>
                <th>Ownership</th>
                <th>Location</th>
                <th>Status</th>
                <th>Shipment</th>
                <th>Availability</th>
              </tr>
            </thead>
            <tbody>
              @for (c of d.items; track c.id) {
                <tr>
                  <td class="reference">{{ c.number }}</td>
                  <td>{{ c.type }}</td>
                  <td>{{ c.ownership }}</td>
                  <td>{{ c.location }}</td>
                  <td><cf-status [value]="c.status" /></td>
                  <td>
                    @if (c.shipmentId) {
                      <a routerLink="/shipments" [queryParams]="{ id: c.shipmentId }">{{
                        c.shipment
                      }}</a>
                    } @else {
                      <span class="muted">Unassigned</span>
                    }
                  </td>
                  <td>
                    @if (!c.shipmentId) {
                      <select
                        #state
                        [value]="c.status"
                        (change)="update(c, state.value)"
                        [disabled]="busy()"
                        [attr.aria-label]="'Availability of ' + c.number"
                      >
                        <option value="Available">Available</option>
                        <option value="UnderMaintenance">Maintenance</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    } @else {
                      <span class="muted">Reserved</span>
                    }
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty">No equipment matches these filters.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <div class="pagination">
          <span>{{ d.total }} containers · Page {{ page }}</span>
          <div>
            <button [disabled]="page === 1" (click)="page = page - 1; load()">Previous</button
            ><button [disabled]="page * d.pageSize >= d.total" (click)="page = page + 1; load()">
              Next
            </button>
          </div>
        </div>
      </section>
    }
    @if (showForm()) {
      <div class="overlay" (click)="showForm.set(false)">
        <section
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Add container"
          (click)="$event.stopPropagation()"
        >
          <button class="close" (click)="showForm.set(false)" aria-label="Close">
            <cf-icon name="close" />
          </button>
          <h2>Add equipment</h2>
          <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
            <label class="full"
              >Container number<input
                formControlName="number"
                placeholder="CGFU1234567"
                maxlength="11" /></label
            ><label
              >Type<select formControlName="type">
                <option>20GP</option>
                <option>40GP</option>
                <option>40HC</option>
                <option>40RF</option>
              </select></label
            ><label
              >Ownership<select formControlName="ownership">
                <option>Owned</option>
                <option>Partner</option>
              </select></label
            ><label class="full"
              >Current location<select formControlName="currentPortId">
                <option [ngValue]="0">Choose port</option>
                @for (p of ports(); track p.id) {
                  <option [ngValue]="p.id">{{ p.name }}</option>
                }
              </select></label
            >
            @if (form.touched && form.invalid) {
              <p class="validation full">
                Use four uppercase letters and seven digits, and choose a port.
              </p>
            }
            <button class="primary full" [disabled]="busy()">Save container</button>
          </form>
        </section>
      </div>
    }
  `,
})
export class InventoryPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  private fb = inject(FormBuilder);
  data = signal<Page<Container> | null>(null);
  ports = signal<Port[]>([]);
  error = signal('');
  loading = signal(true);
  busy = signal(false);
  showForm = signal(false);
  page = 1;
  statuses = ['Available', 'Allocated', 'InTransit', 'UnderMaintenance', 'Unavailable'];
  filters = this.fb.nonNullable.group({ search: '', status: '', port: '' });
  form = this.fb.nonNullable.group({
    number: ['', [Validators.required, Validators.pattern(/^[A-Z]{4}[0-9]{7}$/)]],
    type: '40HC',
    ownership: 'Owned',
    currentPortId: [0, Validators.min(1)],
  });
  async ngOnInit() {
    try {
      this.ports.set(await this.api.get<Port[]>('ports'));
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    }
    await this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      this.data.set(
        await this.api.get<Page<Container>>('containers', {
          ...this.filters.getRawValue(),
          page: this.page,
        }),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.busy.set(true);
    try {
      await this.api.post('containers', this.form.getRawValue());
      this.showForm.set(false);
      this.form.reset({ type: '40HC', ownership: 'Owned', currentPortId: 0, number: '' });
      this.toast.show('Container added to inventory');
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
  async update(c: Container, status: string) {
    this.busy.set(true);
    try {
      await this.api.put(`containers/${c.id}/status`, { status });
      this.toast.show('Availability updated');
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
      await this.load();
    }
  }
}
