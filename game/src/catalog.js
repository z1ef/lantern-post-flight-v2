// The content catalog: every table the sortie generator multiplies together.
// 24 routes x 6 airframes x 5 weathers x 4 loads = 2,880 distinct flights,
// each layered with one of 8 mission kinds and 12 donor parts that storm
// damage can bolt onto your aircraft mid-flight.

export const AIRFRAMES = [
  { id: 'tern', name: 'Tern', emptyKg: 412, cruise: 54, climbBase: 7.4, rollBase: 0.92, wing: '#e8b34b', trim: '#7a4a21' },
  { id: 'kestrel', name: 'Kestrel', emptyKg: 368, cruise: 61, climbBase: 6.6, rollBase: 1.28, wing: '#c8553d', trim: '#5e2418' },
  { id: 'mule', name: 'Mule', emptyKg: 540, cruise: 47, climbBase: 5.8, rollBase: 0.7, wing: '#8a9a5b', trim: '#3f4a26' },
  { id: 'swift', name: 'Swift', emptyKg: 331, cruise: 66, climbBase: 8.1, rollBase: 1.12, wing: '#5b8e7d', trim: '#24473c' },
  { id: 'heron', name: 'Heron', emptyKg: 455, cruise: 52, climbBase: 8.8, rollBase: 0.8, wing: '#d9d3c3', trim: '#6b6250' },
  { id: 'badger', name: 'Badger', emptyKg: 498, cruise: 50, climbBase: 6.1, rollBase: 0.76, wing: '#7d6b91', trim: '#3c3049' },
];

export const WEATHERS = [
  { id: 'glass', name: 'Glass Calm', windX: 0.6, windZ: -0.4, cells: 1, gust: 0.15, label: 'still air, one far cell' },
  { id: 'breeze', name: 'Sea Breeze', windX: 2.4, windZ: 0.8, cells: 2, gust: 0.35, label: 'steady push off the water' },
  { id: 'cross', name: 'Crosswind', windX: -3.6, windZ: 1.6, cells: 2, gust: 0.5, label: 'sideways drift on every drop' },
  { id: 'squall', name: 'Squall Line', windX: 3.1, windZ: -2.2, cells: 3, gust: 0.8, label: 'cells parked over the rings' },
  { id: 'gale', name: 'Gale Warning', windX: -4.8, windZ: -3.0, cells: 4, gust: 1.1, label: 'the whole coast is weather' },
];

export const LOADS = [
  { id: 'light', name: 'Light Post', lanterns: 5, lanternKg: 9, fuel: 70, note: 'nimble from the first minute' },
  { id: 'standard', name: 'Standard Post', lanterns: 8, lanternKg: 11, fuel: 82, note: 'the honest mail run' },
  { id: 'heavy', name: 'Heavy Post', lanterns: 11, lanternKg: 13, fuel: 92, note: 'she wallows until half is gone' },
  { id: 'festival', name: 'Festival Post', lanterns: 14, lanternKg: 12, fuel: 100, note: 'every village lit, every kilo felt' },
];

const ROUTE_HEADS = ['Tern', 'Moth', 'Lantern', 'Gull', 'Ember', 'Salt', 'Amber', 'Velvet', 'Harbor', 'Cinder', 'Willow', 'Beacon'];
const ROUTE_TAILS = ['Coast', 'Reach', 'Shallows', 'Headland', 'Estuary', 'Bluffs', 'Crossing', 'Hollow', 'Causeway', 'Spit', 'Terrace', 'Narrows'];

export const ROUTES = [];
for (let i = 0; i < 24; i += 1) {
  ROUTES.push({
    id: `route-${i + 1}`,
    name: `${ROUTE_HEADS[i % 12]} ${ROUTE_TAILS[(i * 5 + Math.floor(i / 12)) % 12]}`,
    seed: 1200 + i * 37,
    legs: 6 + (i % 5),
    ridge: 0.6 + ((i * 7) % 10) / 12,
  });
}

export const MISSIONS = [
  { id: 'rings', name: 'Ring Run', brief: 'Put a lantern in every lit ring.' },
  { id: 'skim', name: 'Ridge Skim', brief: 'Rings hug the ridge line; stay low and brave.' },
  { id: 'thread', name: 'Storm Thread', brief: 'Rings sit between cells. Thread them, or pay in parts.' },
  { id: 'drift', name: 'Drift Post', brief: 'Crosswind drops: lead every ring upwind.' },
  { id: 'climb', name: 'Climb Post', brief: 'Rings climb the headland; shed weight to reach them.' },
  { id: 'dusk', name: 'Dusk Rush', brief: 'A short timer. Fast and light beats careful.' },
  { id: 'fragile', name: 'Fragile Post', brief: 'Glass lanterns: gentle touchdowns only, hull matters.' },
  { id: 'long', name: 'Long Haul', brief: 'Far villages, thin fuel. Every kilo of climb counts.' },
];

// Donor parts: when a storm cell tears something off, the ground crew's
// cached spare from another airframe goes on — and flies like its donor.
export const DONOR_PARTS = [
  { id: 'kestrel-wing', name: 'Kestrel Wing', donor: 'Kestrel', roll: 1.35, climb: 0.92, drag: 1.04, color: '#c8553d', blurb: 'rolls like a Kestrel, climbs like a brick' },
  { id: 'heron-wing', name: 'Heron Wing', donor: 'Heron', roll: 0.82, climb: 1.24, drag: 0.97, color: '#d9d3c3', blurb: 'floats upward, turns in its own time' },
  { id: 'swift-tail', name: 'Swift Tail', donor: 'Swift', roll: 1.12, climb: 1.05, drag: 0.93, color: '#5b8e7d', blurb: 'slick tail, honest speed' },
  { id: 'mule-prop', name: 'Mule Prop', donor: 'Mule', roll: 0.95, climb: 1.14, drag: 1.08, color: '#8a9a5b', blurb: 'hauls hard, drags its feet' },
  { id: 'badger-skin', name: 'Badger Skin', donor: 'Badger', roll: 0.88, climb: 0.97, drag: 1.02, color: '#7d6b91', blurb: 'armored patches shrug off the next cell' },
  { id: 'tern-rudder', name: 'Tern Rudder', donor: 'Tern', roll: 1.06, climb: 1.0, drag: 0.99, color: '#e8b34b', blurb: 'balanced, forgiving, unremarkable' },
  { id: 'kestrel-tail', name: 'Kestrel Tail', donor: 'Kestrel', roll: 1.22, climb: 0.95, drag: 0.98, color: '#d97b5f', blurb: 'twitchy in the best way' },
  { id: 'heron-prop', name: 'Heron Prop', donor: 'Heron', roll: 0.9, climb: 1.18, drag: 1.05, color: '#efe9da', blurb: 'climbs on faith and pitch' },
  { id: 'swift-wing', name: 'Swift Wing', donor: 'Swift', roll: 1.18, climb: 1.1, drag: 0.95, color: '#7fb3a2', blurb: 'the part every pilot hopes for' },
  { id: 'mule-wing', name: 'Mule Wing', donor: 'Mule', roll: 0.74, climb: 1.02, drag: 1.1, color: '#a3b47c', blurb: 'a barn door that lifts' },
  { id: 'badger-tail', name: 'Badger Tail', donor: 'Badger', roll: 0.8, climb: 1.06, drag: 1.03, color: '#9a88ad', blurb: 'steady as a fence post' },
  { id: 'tern-wing', name: 'Tern Wing', donor: 'Tern', roll: 1.0, climb: 1.08, drag: 0.98, color: '#f0c66d', blurb: 'back to honest handling' },
];

export const FLIGHT_COUNT = ROUTES.length * AIRFRAMES.length * WEATHERS.length * LOADS.length;

export function catalogLine() {
  return `${ROUTES.length} routes x ${AIRFRAMES.length} airframes x ${WEATHERS.length} weathers x ${LOADS.length} loads = ${FLIGHT_COUNT.toLocaleString('en-US')} flights`;
}
