import { Component, input } from '@angular/core';
@Component({
  selector: 'cf-status',
  template: `<span
    class="badge"
    [class.warn]="value() === 'Delayed' || value() === 'Warning' || value() === 'UnderMaintenance'"
    [class.danger]="value() === 'Critical' || value() === 'Cancelled'"
    [class.neutral]="value() === 'Draft' || value() === 'Unavailable'"
    [class.info]="
      value() === 'Booked' ||
      value() === 'ContainerAllocated' ||
      value() === 'Allocated' ||
      value() === 'InTransit'
    "
    >{{ label() }}</span
  >`,
})
export class Status {
  value = input('');
  label() {
    return this.value().replace(/([a-z])([A-Z])/g, '$1 $2');
  }
}
@Component({
  selector: 'cf-loading',
  template: `<div class="skeleton" aria-label="Loading" role="status">
    <span></span><span></span><span></span>
  </div>`,
})
export class Loading {}
