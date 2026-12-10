import { DialogFocus } from '../../shared/dialog';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api, Toasts, errorMessage } from '../../core/api';
import { Customer } from '../../models/models';
import { Loading } from '../../shared/ui';
@Component({
  selector: 'cf-customers',
  imports: [DialogFocus, ReactiveFormsModule, RouterLink, Loading],
  template: `<div class="page-heading">
      <div>
        <div class="eyebrow">CUSTOMER RELATIONSHIPS</div>
        <h1>The people behind the cargo.</h1>
        <p>Customer contacts for coordinated shipping operations.</p>
      </div>
      <button class="primary" (click)="show.set(true)">＋ Add customer</button>
    </div>
    <div class="filters">
      <input
        class="search-field"
        placeholder="Find a company or contact"
        aria-label="Search customers"
        (input)="search.set($any($event.target).value)"
      />
    </div>
    @if (error()) {
      <div class="error-state">{{ error() }}<button (click)="load()">Retry</button></div>
    } @else if (loading()) {
      <cf-loading />
    } @else {
      <div class="customer-grid">
        @for (c of filtered(); track c.id) {
          <article class="panel customer-card">
            <span class="customer-monogram">{{ c.company.slice(0, 2).toUpperCase() }}</span>
            <h2>{{ c.company }}</h2>
            <p>{{ c.name }}</p>
            <p class="muted">{{ c.email }}</p>
            <a class="button" routerLink="/shipments">Open shipment register</a>
          </article>
        } @empty {
          <div class="empty">No matching customers.</div>
        }
      </div>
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
          <button class="close" (click)="show.set(false)" aria-label="Close">×</button>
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
