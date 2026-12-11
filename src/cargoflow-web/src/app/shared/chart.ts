import {
  AfterViewInit,
  Component,
  ElementRef,
  OnChanges,
  OnDestroy,
  ViewChild,
  input,
} from '@angular/core';
import * as echarts from 'echarts/core';
import { BarChart, LineChart, PieChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
echarts.use([
  BarChart,
  LineChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CanvasRenderer,
]);
@Component({
  selector: 'cf-chart',
  template: `<div #host class="chart" role="img" [attr.aria-label]="label()"></div>`,
})
export class Chart implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('host') host!: ElementRef<HTMLDivElement>;
  option = input<echarts.EChartsCoreOption>({});
  label = input('Operational chart');
  private chart?: echarts.ECharts;
  private observer?: ResizeObserver;
  ngAfterViewInit() {
    this.chart = echarts.init(this.host.nativeElement);
    this.draw();
    this.observer = new ResizeObserver(() => this.chart?.resize());
    this.observer.observe(this.host.nativeElement);
  }
  ngOnChanges() {
    this.draw();
  }
  private draw() {
    this.chart?.setOption(
      {
        backgroundColor: 'transparent',
        color: ['#1d67f0', '#60a5fa', '#0ea5e9', '#f59e0b', '#e5484d', '#94a3b8'],
        textStyle: { color: '#5d7289', fontFamily: 'Manrope, Segoe UI, sans-serif' },
        tooltip: {
          backgroundColor: '#ffffff',
          borderColor: '#e1e9f3',
          borderWidth: 1,
          padding: [10, 12],
          textStyle: { color: '#0a2038', fontFamily: 'Manrope, Segoe UI, sans-serif' },
          extraCssText:
            'box-shadow: 0 16px 36px rgba(10,32,56,.14); border-radius: 12px; font-size: 12px;',
        },
        ...this.option(),
      },
      true,
    );
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    this.chart?.dispose();
  }
}
