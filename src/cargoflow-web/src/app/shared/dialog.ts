import {
  AfterViewInit,
  Directive,
  ElementRef,
  HostListener,
  OnDestroy,
  inject,
} from '@angular/core';
@Directive({ selector: 'section[role="dialog"]' })
export class DialogFocus implements AfterViewInit, OnDestroy {
  private element = inject<ElementRef<HTMLElement>>(ElementRef);
  private previous = document.activeElement as HTMLElement | null;
  private focusables() {
    return Array.from(
      this.element.nativeElement.querySelectorAll<HTMLElement>(
        'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]',
      ),
    ).filter((x) => x.offsetParent !== null);
  }
  ngAfterViewInit() {
    queueMicrotask(() => this.focusables()[0]?.focus());
  }
  @HostListener('keydown', ['$event']) key(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.element.nativeElement.querySelector<HTMLButtonElement>('.close')?.click();
    }
    if (event.key !== 'Tab') return;
    const list = this.focusables();
    const first = list[0],
      last = list.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  ngOnDestroy() {
    this.previous?.focus();
  }
}

