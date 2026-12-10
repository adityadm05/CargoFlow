import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
  },
  {
    path: 'shipments',
    loadComponent: () => import('./features/shipments/shipments').then((m) => m.ShipmentsPage),
  },
  {
    path: 'containers',
    loadComponent: () => import('./features/inventory/inventory').then((m) => m.InventoryPage),
  },
  {
    path: 'voyages',
    loadComponent: () => import('./features/voyages/voyages').then((m) => m.VoyagesPage),
  },
  {
    path: 'tracking',
    loadComponent: () => import('./features/tracking/tracking').then((m) => m.TrackingPage),
  },
  {
    path: 'alerts',
    loadComponent: () => import('./features/alerts/alerts').then((m) => m.AlertsPage),
  },
  {
    path: 'analytics',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardPage),
    data: { analytics: true },
  },
  {
    path: 'customers',
    loadComponent: () => import('./features/customers/customers').then((m) => m.CustomersPage),
  },
  { path: '**', redirectTo: '' },
];
