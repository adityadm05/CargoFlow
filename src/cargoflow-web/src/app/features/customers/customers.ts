import { DialogFocus } from '../../shared/dialog';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Customer } from '../../models/models';
import { Loading } from '../../shared/ui';
import { Icon } from '../../shared/icon';
@Component({
  selector: 'cf-customers',
  imports: [DialogFocus, ReactiveFormsModule, RouterLink, Loading, Icon],
  template: `<div class="page-heading">
      <div>
        <h1>Customer directory</h1>
        <p>Accounts and contacts for booking cargo.</p>
      </div>
      <button class="primary" (click)="show.set(true)"><cf-icon name="plus" /> Add customer</button>
    </div>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else {
      <section class="panel customer-directory">
        <div class="panel-heading">
          <div>
            <h2>Accounts <span class="count">{{ filtered().length }}</span></h2>
            <p>Contacts and shipment ownership</p>
          </div>
          <label class="search-field directory-search"
            ><cf-icon name="search" /><input
              placeholder="Find a company or contact"
              aria-label="Search customers"
              (input)="search.set($any($event.target).value)"
          /></label>
        </div>
        @for (c of filtered(); track c.id) {
          <div class="customer-row">
            <span class="customer-monogram">{{ c.company.slice(0, 2).toUpperCase() }}</span>
            <div class="customer-contact">
              <b>{{ c.company }}</b><small>{{ c.name }}</small>
            </div>
            <a class="customer-email" [href]="'mailto:' + c.email">{{ c.email }}</a>
            <a class="customer-link" routerLink="/shipments"
              ><span>Shipments</span> <cf-icon name="arrow-right"
            /></a>
          </div>
        } @empty {
          <div class="empty">No matching customers.</div>
        }
      </section>
    }
    @if (show()) {
      <div class="overlay" (click)="show.set(false)">
        <section
          class="dialog"
          role="dialog"
          aria-modal="true"
          aria-label="Add customer"
          (click)="$event.stopPropagation()"
        >
          <button class="close" (click)="show.set(false)" aria-label="Close">
            <cf-icon name="close" />
          </button>
          <h2>Add a customer</h2>
          <form class="form-grid" [formGroup]="form" (ngSubmit)="save()">
            <label class="full">Company<input formControlName="company" maxlength="150" /></label
            ><label class="full">Contact name<input formControlName="name" maxlength="150" /></label
            ><label class="full"
              >Contact email<input formControlName="email" type="email" maxlength="200"
            /></label>
            @if (form.touched && form.invalid) {
              <p class="validation full">Enter a company, contact name and valid email address.</p>
            }
            <button class="primary full" [disabled]="busy()">Save customer</button>
          </form>
        </section>
      </div>
    }`,
})
export class CustomersPage implements OnInit {
  private api = inject(Api);
  private toast = inject(Toasts);
  private fb = inject(FormBuilder);
  customers = signal<Customer[]>([]);
  search = signal('');
  filtered = computed(() =>
    this.customers().filter((c) =>
      `${c.company} ${c.name} ${c.email}`.toLowerCase().includes(this.search().toLowerCase()),
    ),
  );
  error = signal('');
  loading = signal(true);
  busy = signal(false);
  show = signal(false);
  form = this.fb.nonNullable.group({
    company: ['', [Validators.required, Validators.maxLength(150)]],
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
  });
  ngOnInit() {
    this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      this.customers.set(await this.api.get<Customer[]>('customers'));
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
      await this.api.post('customers', this.form.getRawValue());
      this.show.set(false);
      this.form.reset();
      this.toast.show('Customer added');
      await this.load();
    } catch (e) {
      this.toast.show(errorMessage(e), true);
    } finally {
      this.busy.set(false);
    }
  }
}
