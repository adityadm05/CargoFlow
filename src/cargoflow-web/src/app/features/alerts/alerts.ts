import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Alert, Page } from '../../models/models';
import { Loading, Status } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-alerts',
  imports: [DatePipe, RouterLink, Loading, Status, Icon],
  template: `<div class="page-heading">
      <div>
        <h1>Operational alerts</h1>
        <p>Open exceptions raised by voyage and equipment rules.</p>
      </div>
      <button class="primary" (click)="evaluate()" [disabled]="busy()">
        <cf-icon name="refresh" /> Evaluate rules
      </button>
    </div>
    <div class="tabs">
      @for (s of ['open', 'resolved', 'all']; track s) {
        <button [class.active]="state === s" (click)="state = s; page = 1; load()">
          {{ s === 'open' ? 'Needs attention' : s === 'resolved' ? 'Resolved' : 'All alerts' }}
        </button>
      }
    </div>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else if (data(); as d) {
      <div class="alert-list">
        @for (a of d.items; track a.id) {
          <article class="panel alert-card">
            <span class="alert-symbol" [class.critical]="a.severity === 'Critical'"
              ><cf-icon name="alert-triangle" /></span
            >            <div class="alert-body">
              <div class="actions">
                <cf-status [value]="a.severity" /><span class="muted">{{
                  a.createdAt | date: 'dd MMM yyyy, HH:mm'
                }}</span>
              </div>
              <h2>{{ a.title }}</h2>
              <p>{{ a.description }}</p>
              <div class="actions">
                @if (a.shipmentId) {
                  <a routerLink="/shipments" [queryParams]="{ id: a.shipmentId }">View shipment</a>
                }
                @if (a.voyageId) {
                  <a routerLink="/tracking" [queryParams]="{ voyage: a.voyageId }">View voyage</a>
                }
                @if (a.resolvedAt) {
                  <span class="teal-text">Resolved {{ a.resolvedAt | date: 'dd MMM, HH:mm' }}</span>
                } @else if (a.acknowledgedAt) {
                  <span class="muted">Acknowledged {{ a.acknowledgedAt | date: 'HH:mm' }}</span>
                }
              </div>
            </div>
            @if (!a.resolvedAt) {
              <div class="alert-actions">
                <button
                  [disabled]="busy() || !!a.acknowledgedAt"
                  (click)="action(a, 'acknowledge')"
                >
                  {{ a.acknowledgedAt ? 'Acknowledged' : 'Acknowledge' }}</button
                ><button class="primary" [disabled]="busy()" (click)="action(a, 'resolve')">
                  Resolve alert
                </button>
              </div>
            }
          </article>
        } @empty {
          <div class="panel empty">
            <h2>All clear.</h2>
            <p>No alerts in this view. Evaluate rules to check current operations.</p>
          </div>
        }
      </div>
      <div class="pagination">
        <span>{{ d.total }} alerts · Page {{ page }}</span>
        <div>
          <button [disabled]="page === 1" (click)="page = page - 1; load()">Previous</button
          ><button [disabled]="page * d.pageSize >= d.total" (click)="page = page + 1; load()">
            Next
          </button>
        </div>
      </div>
    }`,
})
export class AlertsPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  data = signal<Page<Alert> | null>(null);
  error = signal('');
  loading = signal(true);
  busy = signal(false);
  state = 'open';
  page = 1;
  ngOnInit() {
    this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      this.data.set(
        await this.api.get<Page<Alert>>('alerts', { state: this.state, page: this.page }),
      );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  async action(a: Alert, action: string) {
    this.busy.set(true);
    try {
      await this.api.post(`alerts/${a.id}/${action}`);
      this.toast.show(
        action === 'resolve' ? 'Alert resolved. History updated.' : 'Alert acknowledged',
      );
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
  async evaluate() {
    this.busy.set(true);
    try {
      await this.api.post('alerts/evaluate');
      this.toast.show('Operational rules evaluated');
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
}
