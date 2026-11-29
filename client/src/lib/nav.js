import { Gauge, Fuel, Wrench, CalendarDays, FileText } from 'lucide-react';

// The five sections, in nav order. `short` is the phone tab bar label.
export const SECTIONS = [
  { id: 'dashboard', label: 'Dashboard', short: 'Dash', Icon: Gauge },
  { id: 'fuel', label: 'Fuel', short: 'Fuel', Icon: Fuel },
  { id: 'maintenance', label: 'Service log', short: 'Service', Icon: Wrench },
  { id: 'planner', label: 'Planner', short: 'Planner', Icon: CalendarDays },
  { id: 'specs', label: 'Specs', short: 'Specs', Icon: FileText }
];
