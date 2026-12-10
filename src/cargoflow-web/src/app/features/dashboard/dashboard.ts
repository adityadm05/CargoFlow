import { DialogFocus } from '../../shared/dialog';
import { Counter } from '../../shared/counter';
import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Api, errorMessage } from '../../core/api';
import { Dashboard, Voyage } from '../../models/models';
import { Chart } from '../../shared/chart';
import { TrackingMap } from '../../shared/tracking-map';
import { Loading, Status } from '../../shared/ui';
import { gsap } from 'gsap';
@Component({
  selector: 'cf-dashboard',
  imports: [Counter,DialogFocus, DatePipe, DecimalPipe, RouterLink, Chart, TrackingMap, Loading, Status],
  templateUrl: './dashboard.html',
})
export class DashboardPage implements OnInit {
  private api = inject(Api);
  analytics = inject(ActivatedRoute).snapshot.data['analytics'] === true;
  data = signal<Dashboard | null>(null);
  error = signal('');
  selected = signal<Voyage | null>(null);
  loading = signal(true);
  ngOnInit() {
    this.load();
  }
  async load() {
    this.loading.set(true);
    this.error.set('');
    try {
      this.data.set(await this.api.get<Dashboard>(this.analytics ? 'analytics' : 'dashboard'));
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
        setTimeout(
          () =>
            gsap.fromTo(
              '.kpi-value',
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: 0.5, stagger: 0.06 },
            ),
          0,
        );
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.loading.set(false);
    }
  }
  activity() {
    return {
      tooltip: { trigger: 'axis' },
      grid: { left: 34, right: 12, top: 25, bottom: 30 },
      xAxis: {
        type: 'category',
        data: this.data()?.shipmentActivity.map((x) => x.label),
        axisLine: { lineStyle: { color: '#26394b' } },
        axisTick: { show: false },
      },
      yAxis: { type: 'value', minInterval: 1, splitLine: { lineStyle: { color: '#1e3041' } } },
      series: [
        {
          name: 'Shipments',
          type: 'bar',
          barWidth: 18,
          itemStyle: { borderRadius: [4, 4, 0, 0] },
          data: this.data()?.shipmentActivity.map((x) => x.value),
        },
        {
          name: 'Currently delayed',
          type: 'line',
          smooth: true,
          data: this.data()?.shipmentActivity.map((x) => x.delayed),
          itemStyle: { color: '#e8ae68' },
        },
      ],
    };
  }
  utilization() {
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { color: '#8fa4b9' }, itemWidth: 8, itemHeight: 8 },
      series: [
        {
          type: 'pie',
          radius: ['52%', '75%'],
          center: ['50%', '43%'],
          label: { show: false },
          itemStyle: { borderColor: '#101d2b', borderWidth: 5 },
          data: this.data()?.containerUtilization,
        },
      ],
    };
  }
  statuses() {
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, textStyle: { color: '#8fa4b9' } },
      series: [
        {
          type: 'pie',
          radius: ['42%', '66%'],
          center: ['50%', '40%'],
          label: { show: false },
          data: this.data()?.statusDistribution,
        },
      ],
    };
  }
  percent() {
    const d = this.data();
    if (!d) return 0;
    const total = d.containerUtilization.reduce((n, x) => n + x.value, 0);
    return total ? Math.round((d.containersAllocated / total) * 100) : 0;
  }
}

