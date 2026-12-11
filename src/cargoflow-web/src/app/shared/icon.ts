import { Component, computed, input } from '@angular/core';

const ICONS: Record<string, string[]> = {
  overview: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  shipments: ['M21 8.5 12 3 3 8.5v7L12 21l9-5.5z', 'M3.3 8 12 13l8.7-5', 'M12 21v-8'],
  containers: ['M3 7h18v10H3z', 'M7 7v10', 'M12 7v10', 'M17 7v10'],
  vessels: [
    'M4 15l1.4 4h13.2L20 15z',
    'M12 4v11',
    'M12 5l4 4h-8z',
    'M3 15h18',
    'M8 19l-1 2',
    'M16 19l1 2',
  ],
  tracking: [
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
    'm16.2 7.8-2.7 6.1-5.7 2.3 2.7-6.1z',
  ],
  alerts: [
    'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9',
    'M10.3 21a2 2 0 0 0 3.4 0',
  ],
  analytics: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  customers: [
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2',
    'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    'M22 21v-2a4 4 0 0 0-3-3.9',
    'M16 3.1a4 4 0 0 1 0 7.8',
  ],
  menu: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  close: ['M6 6l12 12', 'M18 6 6 18'],
  plus: ['M12 5v14', 'M5 12h14'],
  refresh: ['M20 11a8 8 0 1 0-2.3 6.7', 'M20 4v7h-7'],
  search: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'M21 21l-4.3-4.3'],
  'arrow-right': ['M4 12h15', 'm13 6 6 6-6 6'],
  'arrow-up-right': ['M7 17 17 7', 'M8 7h9v9'],
  guide: [
    'M4 19.5A2.5 2.5 0 0 1 6.5 17H20',
    'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z',
    'M9 7h7',
  ],
  'chevron-down': ['m6 9 6 6 6-6'],
  ship: ['M4 15l1.4 4h13.2L20 15z', 'M12 4v11', 'M12 5l4 4h-8z', 'M3 15h18'],
  'alert-triangle': ['M12 3 2.5 20h19L12 3Z', 'M12 9v5', 'M12 17h.01'],
  clock: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 6v6l4 2'],
  globe: [
    'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z',
    'M2 12h20',
    'M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20Z',
  ],
  check: ['m5 12 4.5 4.5L19 7'],
  anchor: [
    'M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    'M12 8v13',
    'M8 12h8',
    'M3 15c.5 4 4.5 7 9 7s8.5-3 9-7',
    'M3 15h4',
    'M17 15h4',
  ],
};

@Component({
  selector: 'cf-icon',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    @for (d of paths(); track d) {
      <path [attr.d]="d" />
    }
  </svg>`,
  styles: `
    :host {
      display: inline-flex;
      line-height: 0;
      flex-shrink: 0;
    }
    svg {
      width: 1em;
      height: 1em;
      display: block;
    }
  `,
})
export class Icon {
  name = input('');
  paths = computed(() => ICONS[this.name()] ?? ICONS['overview']);
}
