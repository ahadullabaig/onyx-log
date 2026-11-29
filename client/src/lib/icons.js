// Which icon stands for a planner job or a service-log category. Icons always
// sit beside the name, never instead of it: several of these shapes only read
// as bike parts once you know what they label.
import {
  BatteryMedium,
  Bolt,
  CircleDot,
  Cog,
  Disc2,
  Disc3,
  Droplet,
  Droplets,
  Hammer,
  LifeBuoy,
  Link,
  Ruler,
  Sparkles,
  TestTube,
  ThermometerSnowflake,
  Wind,
  Wrench,
  Zap
} from 'lucide-react';

// The factory planner jobs (server/db.js FACTORY_TASKS) and the service-log
// categories (MaintenanceLog CATEGORIES), by their exact names.
const EXACT = new Map([
  ['Chain Clean & Lube', Link],
  ['Drive Chain & Sprocket Replacement', Cog],
  ['Engine Oil & Oil Filter', Droplet],
  ['Fork Oil Replacement', Droplets],
  ['Air Filter Replacement', Wind],
  ['Brake Disc Inspection', Disc3],
  ['Brake Pad Inspection', Disc2],
  ['Brake Fluid Replacement', TestTube],
  ['Coolant Replacement', ThermometerSnowflake],
  ['Battery Inspection', BatteryMedium],
  ['Spark Plug Replacement', Zap],
  ['Valve Clearance Check', Ruler],
  ['Bearing Play Check (Steering, Swingarm, Wheels)', LifeBuoy],
  ['Fork Dust Boot Cleaning', Sparkles],

  ['General Service', Wrench],
  ['Engine Oil', Droplet],
  ['Chain Maintenance', Link],
  ['Air Filter', Wind],
  ['Brake Pads', Disc2],
  ['Tires', CircleDot],
  ['Coolant', ThermometerSnowflake],
  ['Spark Plug', Zap],
  ['Accessories & Mods', Bolt],
  ['Other Repairs', Hammer]
]);

// Custom and renamed jobs take the first keyword that matches; order matters
// ("Drive Chain & Sprocket" before "chain", "Fork Oil" before "oil").
const KEYWORDS = [
  [/sprocket/i, Cog],
  [/chain/i, Link],
  [/fork oil/i, Droplets],
  [/fluid/i, TestTube],
  [/disc|rotor/i, Disc3],
  [/brake|pad/i, Disc2],
  [/oil/i, Droplet],
  [/coolant|radiator/i, ThermometerSnowflake],
  [/air filter|airbox/i, Wind],
  [/battery/i, BatteryMedium],
  [/spark|plug|ignition/i, Zap],
  [/valve/i, Ruler],
  [/bearing|steering|swingarm/i, LifeBuoy],
  [/tyre|tire|wheel|pressure/i, CircleDot],
  [/clean|wash|dust/i, Sparkles],
  [/accessor|\bmods?\b/i, Bolt],
  [/repair|accident|crash/i, Hammer]
];

export function partIcon(name = '') {
  if (EXACT.has(name)) return EXACT.get(name);
  const hit = KEYWORDS.find(([pattern]) => pattern.test(name));
  return hit ? hit[1] : Wrench;
}
