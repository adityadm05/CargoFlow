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
import { Icon } from '../../shared/icon';
import { gsap } from 'gsap';
@Component({
  selector: 'cf-dashboard',
  imports: [Counter, DialogFocus, DatePipe, DecimalPipe, RouterLink, Chart, TrackingMap, Loading, Status, Icon],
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
      legend: {
        bottom: 0,
        left: 0,
        icon: 'circle',
        itemWidth: 7,
        itemHeight: 7,
        itemGap: 18,
        textStyle: { color: '#5d7289', fontSize: 10 },
      },
      grid: { left: 34, right: 12, top: 20, bottom: 48 },
      xAxis: {
        type: 'category',
        data: this.data()?.shipmentActivity.map((x) => x.label),
        axisLine: { lineStyle: { color: '#e1e9f3' } },
        axisTick: { show: false },
        axisLabel: { color: '#72869b', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#72869b', fontSize: 10 },
        splitLine: { lineStyle: { color: '#edf3f9' } },
      },
      series: [
        {
          name: 'Shipments',
          type: 'bar',
          barWidth: 20,
          itemStyle: {
            borderRadius: [6, 6, 0, 0],
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: '#6ea8ff' },
                { offset: 1, color: '#1d67f0' },
              ],
            },
          },
          data: this.data()?.shipmentActivity.map((x) => x.value),
        },
        {
          name: 'Currently delayed',
          type: 'line',
          smooth: true,
          data: this.data()?.shipmentActivity.map((x) => x.delayed),
          itemStyle: { color: '#f59e0b' },
          lineStyle: { color: '#f59e0b', width: 2.5 },
          symbol: 'circle',
          symbolSize: 6,
        },
      ],
    };
  }
  utilization() {
    return {
      tooltip: { trigger: 'item' },
      legend: {
        bottom: 0,
        icon: 'circle',
        itemWidth: 7,
        itemHeight: 7,
        textStyle: { color: '#5d7289', fontSize: 10 },
      },
      series: [
        {
          type: 'pie',
          radius: ['52%', '75%'],
          center: ['50%', '43%'],
          label: { show: false },
          itemStyle: { borderColor: '#ffffff', borderWidth: 5 },
          data: this.data()?.containerUtilization,
        },
      ],
    };
  }
  statuses() {
    return {
      tooltip: { trigger: 'item' },
      legend: {
        bottom: 0,
        icon: 'circle',
        itemWidth: 7,
        itemHeight: 7,
        textStyle: { color: '#5d7289', fontSize: 10 },
      },
      series: [
        {
          type: 'pie',
          radius: ['42%', '66%'],
          center: ['50%', '40%'],
          label: { show: false },
          itemStyle: { borderColor: '#ffffff', borderWidth: 4 },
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

