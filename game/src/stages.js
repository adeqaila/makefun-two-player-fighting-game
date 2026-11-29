// The five stages. Each one is data: a sky gradient, a sun or moon, far and
// near silhouette layers, a ground, and the little things that drift through
// the air. The renderer draws each stage from these numbers.

export const STAGES = [
  {
    id: 'rooftop',
    name: 'Dusk Rooftop',
    sky: ['#2b1a4d', '#7a2f5e', '#e8704a', '#f2a65e'],
    sun: { x: 0.68, y: 0.42, r: 90, color: '#ffd9a0', glow: '#ff9a5e' },
    far: { kind: 'roofs', color: '#3a2150' },
    mid: { kind: 'lanterns', color: '#241536' },
    ground: { color: '#4a2c3a', edge: '#f2c14e' },
    drift: { kind: 'embers', color: '#ffb35e', count: 26 },
    fog: 'rgba(242, 166, 94, 0.10)',
  },
  {
    id: 'reef',
    name: 'Coral Reef',
    sky: ['#062a4d', '#0d4a6e', '#14688a', '#1d8aa8'],
    sun: { x: 0.3, y: 0.18, r: 70, color: '#bfefff', glow: '#7fd4ff' },
    far: { kind: 'kelp', color: '#0a3a55' },
    mid: { kind: 'coral', color: '#0d2f45' },
    ground: { color: '#3a4a3d', edge: '#8fe3ff' },
    drift: { kind: 'bubbles', color: '#bfefff', count: 30 },
    fog: 'rgba(127, 212, 255, 0.10)',
  },
  {
    id: 'clocktower',
    name: 'Clocktower',
    sky: ['#1a1a2e', '#2e2a4d', '#5e3a5e', '#8a5a6e'],
    sun: { x: 0.5, y: 0.3, r: 80, color: '#f2d06a', glow: '#ffd94e' },
    far: { kind: 'gears', color: '#241d3a' },
    mid: { kind: 'tower', color: '#1a1430' },
    ground: { color: '#3a2f2a', edge: '#f2d06a' },
    drift: { kind: 'sparks', color: '#ffd94e', count: 22 },
    fog: 'rgba(242, 208, 106, 0.08)',
  },
  {
    id: 'temple',
    name: 'Snow Temple',
    sky: ['#1d2a4d', '#3d5a7a', '#7aa8c9', '#c9e2f2'],
    sun: { x: 0.72, y: 0.22, r: 64, color: '#ffffff', glow: '#c9e2f2' },
    far: { kind: 'peaks', color: '#2a3d5e' },
    mid: { kind: 'temple', color: '#1d2f4d' },
    ground: { color: '#d8e8f2', edge: '#3d7ea8' },
    drift: { kind: 'snow', color: '#ffffff', count: 40 },
    fog: 'rgba(255, 255, 255, 0.12)',
  },
  {
    id: 'garden',
    name: 'Moonlit Garden',
    sky: ['#12082e', '#2a1a5e', '#5e2a7a', '#8a4a8e'],
    sun: { x: 0.24, y: 0.2, r: 66, color: '#f2e8ff', glow: '#c9a6ff' },
    far: { kind: 'trees', color: '#1d103d' },
    mid: { kind: 'torii', color: '#160b30' },
    ground: { color: '#2a3d2e', edge: '#ff9ec2' },
    drift: { kind: 'petals', color: '#ff9ec2', count: 30 },
    fog: 'rgba(201, 166, 255, 0.10)',
  },
];

/** Find a stage by id; falls back to the first stage. */
export function stageById(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
