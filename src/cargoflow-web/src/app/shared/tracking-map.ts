import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnChanges,
  OnDestroy,
  ViewChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import * as maplibregl from 'maplibre-gl';
import { Voyage } from '../models/models';
@Component({
  selector: 'cf-tracking-map',
  template: `<div class="map-wrap">
    <div #host class="map-canvas" aria-label="Interactive simulated vessel routes"></div>
    <span class="map-label">SIMULATED TRACKING · NOT AIS</span
    ><button class="map-motion" (click)="paused.set(!paused())">
      {{ paused() ? 'Resume motion' : 'Pause motion' }}
    </button>
    @if (error()) {
      <div class="map-error">{{ error() }}</div>
    }
    <div class="map-key"><i></i> Vessel position <span>—</span> Planned sea route</div>
  </div>`,
})
export class TrackingMap implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('host') host!: ElementRef<HTMLDivElement>;
  voyages = input<Voyage[]>([]);
  selected = output<Voyage>();
  error = signal('');
  paused = signal(false);
  private map?: maplibregl.Map;
  private markers: maplibregl.Marker[] = [];
  private frame = 0;
  private started = performance.now();
  private zone = inject(NgZone);
  private observer?: ResizeObserver;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      try {
        maplibregl.setWorkerUrl('/maplibre/maplibre-gl-worker.mjs');
        this.map = new maplibregl.Map({
          container: this.host.nativeElement,
          style: 'https://tiles.openfreemap.org/styles/positron',
          center: [52, 26],
          zoom: 1.8,
          minZoom: 1,
          maxZoom: 10,
          attributionControl: { compact: true },
        });
        this.map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        this.map.on('load', () => this.draw());
        this.map.on('error', () =>
          this.zone.run(() =>
            this.error.set('Some map tiles could not load. Voyage details remain available.'),
          ),
        );
        this.observer = new ResizeObserver(() => this.map?.resize());
        this.observer.observe(this.host.nativeElement);
      } catch {
        this.zone.run(() =>
          this.error.set('Interactive map requires WebGL. Use the voyage list to inspect routes.'),
        );
      }
    });
  }
  ngOnChanges() {
    if (this.map?.isStyleLoaded()) this.draw();
  }
  private draw() {
    const map = this.map;
    if (!map) return;
    cancelAnimationFrame(this.frame);
    this.markers.forEach((m) => m.remove());
    this.markers = [];
    const features = this.voyages()
      .filter((v) => v.route.length > 1)
      .map((v) => ({
        type: 'Feature' as const,
        properties: { id: v.id },
        geometry: { type: 'LineString' as const, coordinates: v.route },
      }));
    if (map.getSource('routes'))
      (map.getSource('routes') as maplibregl.GeoJSONSource).setData({
        type: 'FeatureCollection',
        features,
      });
    else {
      map.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features } });
      map.addLayer({
        id: 'routes',
        type: 'line',
        source: 'routes',
        paint: {
          'line-color': '#1d67f0',
          'line-width': 1.4,
          'line-opacity': 0.38,
          'line-dasharray': [3, 3],
        },
      });
      map.addSource('progress', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'progress',
        type: 'line',
        source: 'progress',
        paint: { 'line-color': '#0b45ad', 'line-width': 2.8 },
      });
    }
    const ports = new Map<string, number[]>();
    for (const v of this.voyages()) {
      if (v.route.length < 2) continue;
      ports.set(v.origin, v.route[0]);
      ports.set(v.destination, v.route[v.route.length - 1]);
    }
    for (const [name, pos] of ports) {
      const el = document.createElement('div');
      el.className = 'port-marker';
      el.textContent = name;
      this.markers.push(
        new maplibregl.Marker({ element: el }).setLngLat(pos as [number, number]).addTo(map),
      );
    }
    const ships = this.voyages()
      .filter((v) => v.route.length > 1)
      .map((v) => {
        const el = document.createElement('button');
        el.className = 'vessel-marker';
        el.title = `${v.vessel} · ${v.reference} · simulated`;
        el.setAttribute('aria-label', el.title);
        el.innerHTML =
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15l1.4 4h13.2L20 15z"/><path d="M12 4v11"/><path d="M12 5l4 4h-8z"/><path d="M3 15h18"/></svg>';
        el.onclick = () => this.zone.run(() => this.selected.emit(v));
        const marker = new maplibregl.Marker({ element: el })
          .setLngLat(v.position as [number, number])
          .addTo(map);
        this.markers.push(marker);
        return { v, marker };
      });
    this.started = performance.now();
    let last = 0;
    const animate = (time: number) => {
      if (time - last > 80) {
        last = time;
        const active = [];
        for (const { v, marker } of ships) {
          const extra =
            this.reduced || this.paused() || v.progress === 0 || v.progress === 1
              ? 0
              : ((time - this.started) / 180000) * 0.04;
          const p = Math.min(v.progress + extra, 1);
          const f = p * (v.route.length - 1),
            i = Math.min(Math.floor(f), v.route.length - 2),
            t = f - i;
          const pos: [number, number] = [
            v.route[i][0] + (v.route[i + 1][0] - v.route[i][0]) * t,
            v.route[i][1] + (v.route[i + 1][1] - v.route[i][1]) * t,
          ];
          marker.setLngLat(pos);
          active.push({
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: [...v.route.slice(0, i + 1), pos],
            },
          });
        }
        (map.getSource('progress') as maplibregl.GeoJSONSource)?.setData({
          type: 'FeatureCollection',
          features: active,
        });
      }
      this.frame = requestAnimationFrame(animate);
    };
    this.zone.runOutsideAngular(() => (this.frame = requestAnimationFrame(animate)));
  }
  ngOnDestroy() {
    cancelAnimationFrame(this.frame);
    this.observer?.disconnect();
    this.markers.forEach((m) => m.remove());
    this.map?.remove();
  }
}
