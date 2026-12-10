import { DialogFocus } from './shared/dialog';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Toasts } from './core/api';

@Component({
  selector: 'app-root',
  imports: [DialogFocus, RouterOutlet, RouterLink, RouterLinkActive, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly toasts = inject(Toasts);
  readonly menu = signal(false);
  readonly guide = signal(false);
  readonly today = new Date();
  readonly links = [
    { path: '/', icon: '◫', label: 'Overview', exact: true },
    { path: '/shipments', icon: '▤', label: 'Shipments', exact: false },
    { path: '/containers', icon: '▦', label: 'Containers', exact: false },
    { path: '/voyages', icon: '⚓', label: 'Vessels & voyages', exact: false },
    { path: '/tracking', icon: '◎', label: 'Vessel tracking', exact: false },
    { path: '/alerts', icon: '♧', label: 'Operational alerts', exact: false },
    { path: '/analytics', icon: '▥', label: 'Analytics', exact: false },
    { path: '/customers', icon: '◉', label: 'Customers', exact: false },
  ];
}
