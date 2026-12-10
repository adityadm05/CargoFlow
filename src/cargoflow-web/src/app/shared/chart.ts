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
        color: ['#4dd9bf', '#4e9bdf', '#e8ae68', '#e56f76', '#73869b'],
        textStyle: { color: '#8fa4b9', fontFamily: 'Inter, Segoe UI, sans-serif' },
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
