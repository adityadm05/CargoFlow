import { Component, OnChanges, OnDestroy, input, signal } from '@angular/core';
import { gsap } from 'gsap';
@Component({selector:'cf-counter',template:`<span [attr.aria-label]="value()">{{display()}}</span>`})
export class Counter implements OnChanges, OnDestroy {
  value=input(0);display=signal('0');private tween?:gsap.core.Tween;
  ngOnChanges(){this.tween?.kill();if(matchMedia('(prefers-reduced-motion: reduce)').matches){this.display.set(this.value().toLocaleString());return;}const count={value:0};this.tween=gsap.to(count,{value:this.value(),duration:0.75,ease:'power2.out',onUpdate:()=>this.display.set(Math.round(count.value).toLocaleString())});}
  ngOnDestroy(){this.tween?.kill();}
}
