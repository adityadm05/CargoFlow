import { DialogFocus } from '../../shared/dialog';
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Port, Vessel, Voyage } from '../../models/models';
import { Loading, Status } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-voyages',
  imports: [DialogFocus, DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink, Loading, Status, Icon],
  template: `<div class="page-heading">
      <div>
        <h1>Fleet and schedules</h1>
        <p>Vessel capacity, status and scheduled voyages.</p>
      </div>
      <div class="actions">
        <button (click)="modal.set('vessel')"><cf-icon name="plus" /> Add vessel</button
        ><button class="primary" (click)="modal.set('voyage')">
          <cf-icon name="plus" /> Schedule voyage
        </button>
      </div>
    </div>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else {
      <section class="panel fleet-roster">
        <div class="panel-heading">
          <div>
            <h2>Fleet <span class="count">{{ vessels().length }}</span></h2>
            <p>Vessel capacity and current status</p>
          </div>
        </div>
        <div class="fleet-columns" aria-hidden="true">
          <span></span><span>Vessel</span><span>Capacity</span><span>Status</span>
        </div>
        @for (v of vessels(); track v.id) {
          <div class="fleet-row">
            <span class="fleet-ship"><cf-icon name="ship" /></span>
            <div class="fleet-name">
              <b>{{ v.name }}</b><small>{{ v.reference }}</small>
            </div>
            <span class="fleet-teu">{{ v.capacityTeu | number }} <small>TEU</small></span>
            <cf-status [value]="v.status" />
          </div>
        } @empty {
          <div class="empty">Add your first vessel.</div>
        }
      </section>
      <section class="panel">
        <div class="panel-heading">
          <h2>
            Voyage schedule <span class="count">{{ voyages().length }}</span>
          </h2>
          <span class="muted">Estimated arrivals in local time</span>
        </div>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Voyage</th>
                <th>Vessel</th>
                <th>Route</th>
                <th>Departure</th>
                <th>Estimated arrival</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (v of voyages(); track v.id) {
                <tr>
                  <td class="reference">{{ v.reference }}</td>
                  <td>{{ v.vessel }}</td>
                  <td>{{ v.origin }} → {{ v.destination }}</td>
                  <td>{{ v.departure | date: 'dd MMM yyyy' }}</td>
                  <td>{{ v.eta | date: 'dd MMM yyyy' }}</td>
                  <td><cf-status [value]="v.status" /></td>
                  <td><a routerLink="/tracking" [queryParams]="{ voyage: v.id }">Inspect</a></td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="empty">Schedule your first voyage.</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
    @if (modal()) {
      <div class="overlay" (click)="modal.set('')">
        <section
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Fleet form"
          (click)="$event.stopPropagation()"
        >
          <button class="close" (click)="modal.set('')" aria-label="Close">
            <cf-icon name="close" />
          </button>
          <h2>{{ modal() === 'vessel' ? 'Add a vessel' : 'Schedule a voyage' }}</h2>
          @if (modal() === 'vessel') {
            <form class="form-grid" [formGroup]="vesselForm" (ngSubmit)="saveVessel()">
              <label class="full">Vessel name<input formControlName="name" maxlength="150" /></label
              ><label>Vessel reference<input formControlName="reference" maxlength="50" /></label
              ><label
                >Capacity (TEU)<input
                  formControlName="capacityTeu"
                  type="number"
                  min="1"
                  max="30000" /></label
              ><button class="primary full" [disabled]="busy() || vesselForm.invalid">
                Save vessel
              </button>
            </form>
          } @else {
            <form class="form-grid" [formGroup]="voyageForm" (ngSubmit)="saveVoyage()">
              <label>Voyage reference<input formControlName="reference" maxlength="50" /></label
              ><label
                >Vessel<select formControlName="vesselId">
                  <option [ngValue]="0">Choose vessel</option>
                  @for (v of vessels(); track v.id) {
                    <option [ngValue]="v.id">{{ v.name }}</option>
                  }
                </select></label
              ><label
                >Origin<select formControlName="originPortId">
                  <option [ngValue]="0">Choose port</option>
                  @for (p of ports(); track p.id) {
                    <option [ngValue]="p.id">{{ p.name }}</option>
                  }
                </select></label
              ><label
                >Destination<select formControlName="destinationPortId">
                  <option [ngValue]="0">Choose port</option>
                  @for (p of ports(); track p.id) {
                    <option [ngValue]="p.id">{{ p.name }}</option>
                  }
                </select></label
              ><label
                >Departure (local time)<input
                  formControlName="departure"
                  type="datetime-local" /></label
              ><label
                >Estimated arrival (local time)<input formControlName="eta" type="datetime-local"
              /></label>
              <p class="muted full">
                Demo sea routes: Mumbai–Rotterdam (both directions), Mumbai–Singapore,
                Singapore–Shanghai, Jebel Ali–Mumbai.
              </p>
              <button class="primary full" [disabled]="busy() || voyageForm.invalid">
                Schedule voyage
              </button>
            </form>
          }
        </section>
      </div>
    }`,
})
export class VoyagesPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  private fb = inject(FormBuilder);
  voyages = signal<Voyage[]>([]);
  vessels = signal<Vessel[]>([]);
  ports = signal<Port[]>([]);
  error = signal('');
  loading = signal(true);
  busy = signal(false);
  modal = signal('');
  vesselForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    reference: ['', Validators.required],
    capacityTeu: [4000, [Validators.min(1), Validators.max(30000), Validators.required]],
  });
  voyageForm = this.fb.nonNullable.group({
    reference: ['', Validators.required],
    vesselId: [0, Validators.min(1)],
    originPortId: [0, Validators.min(1)],
    destinationPortId: [0, Validators.min(1)],
    departure: ['', Validators.required],
    eta: ['', Validators.required],
  });
  ngOnInit() {
    this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const [v, s, p] = await Promise.all([
        this.api.get<Voyage[]>('voyages'),
        this.api.get<Vessel[]>('vessels'),
        this.api.get<Port[]>('ports'),
      ]);
      this.voyages.set(v);
      this.vessels.set(s);
      this.ports.set(p);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async saveVessel() {
    if (this.vesselForm.invalid) return;
    await this.save('vessels', this.vesselForm.getRawValue());
  }
  async saveVoyage() {
    if (this.voyageForm.invalid) return;
    const r = this.voyageForm.getRawValue();
    await this.save('voyages', {
      ...r,
      departure: new Date(r.departure).toISOString(),
      eta: new Date(r.eta).toISOString(),
    });
  }
  private async save(path: string, body: unknown) {
    this.busy.set(true);
    try {
      await this.api.post(path, body);
      this.modal.set('');
      this.toast.show('Fleet record saved');
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
}
