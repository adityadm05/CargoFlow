export interface Page<T> {
  items: T[];
  total: number;
  pageNumber: number;
  pageSize: number;
}
export interface Port {
  id: number;
  code: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
}
export interface Customer {
  id: number;
  name: string;
  email: string;
  company: string;
}
export interface Shipment {
  id: number;
  reference: string;
  cargo: string;
  weightKg: number;
  requiredContainers: number;
  customerId: number;
  customer: string;
  originPortId: number;
  origin: string;
  destinationPortId: number;
  destination: string;
  status: string;
  voyageId: number | null;
  voyage: string | null;
  eta: string | null;
  createdAt: string;
  allocatedContainers: number;
}
export interface Container {
  id: number;
  number: string;
  type: string;
  ownership: string;
  currentPortId: number;
  location: string;
  status: string;
  shipmentId: number | null;
  shipment: string | null;
}
export interface Voyage {
  id: number;
  reference: string;
  vesselId: number;
  vessel: string;
  capacityTeu: number;
  originPortId: number;
  origin: string;
  destinationPortId: number;
  destination: string;
  departure: string;
  eta: string;
  originalEta: string;
  status: string;
  route: number[][];
  progress: number;
  position: number[];
}
export interface Vessel {
  id: number;
  name: string;
  reference: string;
  capacityTeu: number;
  status: string;
}
export interface Alert {
  id: number;
  title: string;
  description: string;
  severity: string;
  shipmentId: number | null;
  voyageId: number | null;
  createdAt: string;
  acknowledgedAt: string | null;
  resolvedAt: string | null;
}
export interface Activity {
  id: number;
  shipmentId: number;
  shipment: string;
  description: string;
  createdAt: string;
}
export interface ShipmentDetail {
  shipment: Shipment;
  containers: Container[];
  timeline: { id: number; description: string; status: string; createdAt: string }[];
}
export interface Dashboard {
  totalShipments: number;
  activeShipments: number;
  containersAvailable: number;
  containersAllocated: number;
  activeVoyages: number;
  delayedShipments: number;
  unresolvedAlerts: number;
  shipmentActivity: { label: string; value: number; delayed: number }[];
  statusDistribution: { name: string; value: number }[];
  containerUtilization: { name: string; value: number }[];
  recentShipments: Shipment[];
  recentActivity: Activity[];
  upcomingArrivals: Voyage[];
  alerts: Alert[];
  voyages: Voyage[];
  voyagePerformance: { onTime: number; delayed: number; averageDelayHours: number };
}
