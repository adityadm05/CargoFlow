import { DialogFocus } from './shared/dialog';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Toasts } from './core/api';
import { Icon } from './shared/icon';

@Component({
  selector: 'app-root',
  imports: [DialogFocus, RouterOutlet, RouterLink, RouterLinkActive, DatePipe, Icon],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly toasts = inject(Toasts);
  readonly menu = signal(false);
  readonly guide = signal(false);
  readonly today = new Date();
  readonly navGroups = [
    {
      label: 'Operations',
      links: [
        { path: '/', icon: 'overview', label: 'Overview', exact: true },
        { path: '/shipments', icon: 'shipments', label: 'Shipments', exact: false },
        { path: '/containers', icon: 'containers', label: 'Containers', exact: false },
        { path: '/voyages', icon: 'vessels', label: 'Vessels', exact: false },
        { path: '/tracking', icon: 'tracking', label: 'Tracking', exact: false },
        { path: '/alerts', icon: 'alerts', label: 'Alerts', exact: false },
      ],
    },
    {
      label: 'Manage',
      links: [
        { path: '/analytics', icon: 'analytics', label: 'Analytics', exact: false },
        { path: '/customers', icon: 'customers', label: 'Customers', exact: false },
      ],
    },
  ];
}
