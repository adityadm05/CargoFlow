import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Voyage } from '../../models/models';
import { TrackingMap } from '../../shared/tracking-map';
import { Loading, Status } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-tracking',
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, RouterLink, TrackingMap, Loading, Status, Icon],
  template: `
    <div class="page-heading">
      <div>
        <h1>Vessel tracking</h1>
        <p>Planned sea routes, estimated arrivals and simulated positions.</p>
      </div>
      <button (click)="load()"><cf-icon name="refresh" /> Refresh positions</button>
    </div>
    <div class="simulation-banner">
      <b><cf-icon name="alert-triangle" /> Demo / simulated tracking</b
      ><span
        >Positions are calculated from voyage schedules. This is not live AIS or carrier data.</span
      >
    </div>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else {
      <div class="tracking-layout">
        <section class="panel tracking-full">
          <cf-tracking-map [voyages]="voyages()" (selected)="selected.set($event)" />
        </section>
        <aside class="panel voyage-inspector">
          @if (selected(); as v) {
            <span class="eyebrow">SELECTED VOYAGE</span>
            <h2>{{ v.vessel }}</h2>
            <p class="muted">{{ v.reference }}</p>
            <cf-status [value]="v.status" />
            <div class="route-vertical">
              <div>
                <i></i><span><small>ORIGIN</small>{{ v.origin }}</span>
              </div>
              <div>
                <i></i><span><small>DESTINATION</small>{{ v.destination }}</span>
              </div>
            </div>
            <div class="progress-track"><span [style.width.%]="v.progress * 100"></span></div>
            <p class="muted">{{ v.progress * 100 | number: '1.0-0' }}% of scheduled journey</p>
            <dl>
              <dt>Departure</dt>
              <dd>{{ v.departure | date: 'dd MMM yyyy, HH:mm' }}</dd>
              <dt>Estimated arrival</dt>
              <dd>{{ v.eta | date: 'dd MMM yyyy, HH:mm' }}</dd>
              <dt>Original arrival</dt>
              <dd>{{ v.originalEta | date: 'dd MMM yyyy, HH:mm' }}</dd>
              <dt>Vessel capacity</dt>
              <dd>{{ v.capacityTeu | number }} TEU</dd>
            </dl>
            @if (demo()) {
              <form class="delay-form" [formGroup]="form" (ngSubmit)="delay()">
                <h3>Simulate an exception</h3>
                <label
                  >Delay (hours)<input
                    type="number"
                    formControlName="hours"
                    min="1"
                    max="168" /></label
                ><label>Operational reason<input formControlName="reason" maxlength="250" /></label
                ><button class="warning-button" [disabled]="busy() || form.invalid">
                  {{ busy() ? 'Updating ETA…' : 'Simulate vessel delay' }}</button
                ><small>Updates ETA, shipment history and operational alerts.</small>
              </form>
            }
            <a class="button" routerLink="/alerts">Open operational alerts</a>
          } @else {
            <div class="empty">Select a vessel on the map or in the voyage list.</div>
          }
        </aside>
      </div>
      <section class="panel">
        <div class="panel-heading">
          <h2>Voyage directory</h2>
          <span class="muted">Select a voyage to inspect</span>
        </div>
        <div class="voyage-cards">
          @for (v of voyages(); track v.id) {
            <button
              class="voyage-card"
              [class.selected]="selected()?.id === v.id"
              (click)="selected.set(v)"
            >
              <span class="ship-tile"><cf-icon name="ship" /></span><b>{{ v.vessel }}</b
              ><small>{{ v.reference }}</small>
              <p>{{ v.origin }} → {{ v.destination }}</p>
              <cf-status [value]="v.status" />
            </button>
          }
        </div>
      </section>
    }
  `,
})
export class TrackingPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  voyages = signal<Voyage[]>([]);
  selected = signal<Voyage | null>(null);
  error = signal('');
  loading = signal(true);
  busy = signal(false);
  demo = signal(false);
  form = this.fb.nonNullable.group({
    hours: [12, [Validators.min(1), Validators.max(168), Validators.required]],
    reason: [
      'Port congestion',
      [Validators.required, Validators.minLength(5), Validators.maxLength(250)],
    ],
  });
  async ngOnInit() {
    try {
      this.demo.set((await this.api.get<{ demoControls: boolean }>('capabilities')).demoControls);
    } catch {}
    await this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      const v = await this.api.get<Voyage[]>('voyages');
      this.voyages.set(v);
      const id = this.selected()?.id ?? Number(this.route.snapshot.queryParamMap.get('voyage'));
      this.selected.set(v.find((x) => x.id === id) ?? v[0] ?? null);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async delay() {
    if (this.form.invalid || !this.selected()) return;
    this.busy.set(true);
    try {
      await this.api.post(`voyages/${this.selected()!.id}/delay`, this.form.getRawValue());
      this.toast.show('Simulated delay recorded. ETA and operational alerts updated.');
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
}
