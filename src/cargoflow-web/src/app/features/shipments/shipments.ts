import { DialogFocus } from '../../shared/dialog';
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import {
  Container,
  Customer,
  Page,
  Port,
  Shipment,
  ShipmentDetail,
  Voyage,
} from '../../models/models';
import { Loading, Status } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-shipments',
  imports: [DialogFocus, DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink, Loading, Status, Icon],
  templateUrl: './shipments.html',
})
export class ShipmentsPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  data = signal<Page<Shipment> | null>(null);
  ports = signal<Port[]>([]);
  customers = signal<Customer[]>([]);
  detail = signal<ShipmentDetail | null>(null);
  voyages = signal<Voyage[]>([]);
  equipment = signal<Container[]>([]);
  loading = signal(true);
  busy = signal(false);
  chosenVoyage = signal('');
  chosenContainer = signal('');
  error = signal('');
  formOpen = signal(false);
  editing = signal<number | null>(null);
  page = 1;
  statuses = [
    'Draft',
    'Booked',
    'ContainerAllocated',
    'InTransit',
    'Arrived',
    'Delivered',
    'Delayed',
    'Cancelled',
  ];
  filters = this.fb.nonNullable.group({
    search: '',
    status: '',
    origin: '',
    destination: '',
    customer: '',
  });
  form = this.fb.nonNullable.group({
    cargo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(200)]],
    weightKg: [10000, [Validators.required, Validators.min(0.01), Validators.max(10000000)]],
    requiredContainers: [1, [Validators.required, Validators.min(1), Validators.max(100)]],
    customerId: [0, [Validators.min(1)]],
    originPortId: [0, [Validators.min(1)]],
    destinationPortId: [0, [Validators.min(1)]],
  });
  async ngOnInit() {
    try {
      const [p, c] = await Promise.all([
        this.api.get<Port[]>('ports'),
        this.api.get<Customer[]>('customers'),
      ]);
      this.ports.set(p);
      this.customers.set(c);
    } catch (e) {
      this.error.set(errorMessage(e));
    }
    await this.load();
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) await this.open(+id);
    if (this.route.snapshot.queryParamMap.has('create')) this.newShipment();
  }
  async load(reset = false) {
    if (reset) this.page = 1;
    this.loading.set(true);
    this.error.set('');
    try {
      this.data.set(
        await this.api.get<Page<Shipment>>('shipments', {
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
  async open(id: number) {
    this.chosenVoyage.set('');
    this.chosenContainer.set('');
    this.busy.set(true);
    try {
      const d = await this.api.get<ShipmentDetail>(`shipments/${id}`);
      this.detail.set(d);
      const [v, c] = await Promise.all([
        this.api.get<Voyage[]>('voyages', {
          origin: d.shipment.originPortId,
          destination: d.shipment.destinationPortId,
          available: true,
        }),
        this.api.get<Page<Container>>('containers', {
          port: d.shipment.originPortId,
          status: 'Available',
          pageSize: 100,
        }),
      ]);
      this.voyages.set(v);
      this.equipment.set(c.items);
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
  newShipment() {
    this.editing.set(null);
    const p = this.ports();
    this.form.reset({
      cargo: '',
      weightKg: 10000,
      requiredContainers: 1,
      customerId: this.customers()[0]?.id ?? 0,
      originPortId: p.find((x) => x.code === 'INBOM')?.id ?? 0,
      destinationPortId: p.find((x) => x.code === 'NLRTM')?.id ?? 0,
    });
    this.formOpen.set(true);
  }
  edit() {
    const s = this.detail()!.shipment;
    this.editing.set(s.id);
    this.form.patchValue(s);
    this.formOpen.set(true);
  }
  async save() {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const r = this.form.getRawValue();
    if (r.originPortId === r.destinationPortId) {
      this.toast.show('Choose different origin and destination ports.', true);
      return;
    }
    this.busy.set(true);
    try {
      let id = this.editing();
      if (id) await this.api.put(`shipments/${id}`, r);
      else id = (await this.api.post<{ id: number }>('shipments', r)).id;
      this.formOpen.set(false);
      this.toast.show(
        this.editing()
          ? 'Shipment updated'
          : 'Shipment created. Assign a voyage to confirm booking.',
      );
      await this.load();
      await this.open(id);
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
  async command(path: string, body: unknown, message: string) {
    if (this.busy()) return;
    const id = this.detail()!.shipment.id;
    this.busy.set(true);
    try {
      await this.api.post(`shipments/${id}/${path}`, body);
      this.toast.show(message);
      await this.load();
      await this.open(id);
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
  transitions(status: string): string[] {
    return (
      (
        {
          ContainerAllocated: ['InTransit', 'Cancelled'],
          InTransit: ['Arrived', 'Delayed'],
          Delayed: ['InTransit', 'Arrived'],
          Arrived: ['Delivered'],
          Draft: ['Cancelled'],
          Booked: ['Cancelled'],
        } as Record<string, string[]>
      )[status] ?? []
    );
  }
  async movePage(offset: number) {
    this.page += offset;
    await this.load();
  }
}
