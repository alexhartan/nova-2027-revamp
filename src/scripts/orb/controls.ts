import { defaults, type ControlGroup } from '../scene/controls';
import { MOST_RINGS } from '../discs/ripple';
import { controls as shared, settings as sharedSettings } from '../sunrise/controls';

type Star = 'blur' | 'spin' | 'energy' | 'shine' | 'fallSize' | 'fallShrink' | 'dropLength';
type Surface =
  | 'surfaceGlow'
  | 'impactLight'
  | 'waveHeight'
  | 'waveTravel'
  | 'waveLength'
  | 'zoom'
  | 'cameraHeight'
  | 'discs'
  | 'discGap'
  | 'discThickness'
  | 'discShine'
  | 'reflection';

const star: ControlGroup<Star | Surface>[] = [
  {
    legend: 'Orb',
    controls: [
      { name: 'blur', label: 'Blur', min: 0, max: 40, step: 1, value: 40, unit: 'px' },
      { name: 'spin', label: 'Spin speed', min: 0, max: 1.5, step: 0.1, value: 0.4, unit: 'x' },
      { name: 'energy', label: 'Energy', min: 0, max: 2, step: 0.1, value: 1.6, unit: 'x' },
      { name: 'shine', label: 'Adaptive shine', min: 0, max: 1.5, step: 0.1, value: 1, unit: 'x', mouseOnly: true },
      { name: 'fallSize', label: 'Size during the fall', min: 0.5, max: 3, step: 0.1, value: 1, unit: 'x' },
      { name: 'fallShrink', label: 'Shrinking factor', min: 0, max: 60, step: 5, value: 20, unit: '%' },
      { name: 'dropLength', label: 'Length of the drop', min: 60, max: 500, step: 10, value: 200, unit: 'vh' },
    ],
  },
  {
    legend: 'Surface',
    controls: [
      { name: 'surfaceGlow', label: 'Glow', min: 0, max: 2, step: 0.1, value: 1, unit: 'x' },
      { name: 'impactLight', label: 'Impact light', min: 0, max: 2, step: 0.1, value: 1, unit: 'x' },
      { name: 'waveHeight', label: 'Wave height', min: 0, max: 3, step: 0.1, value: 1, unit: 'x' },
      { name: 'waveTravel', label: 'Propagation speed', min: 0.2, max: 5, step: 0.1, value: 1, unit: 'x' },
      { name: 'waveLength', label: 'Wave length', min: 0.4, max: 3, step: 0.1, value: 1, unit: 'x' },
      { name: 'zoom', label: 'Zoom on scroll', min: 1, max: 4, step: 0.1, value: 2, unit: 'x' },
      { name: 'cameraHeight', label: 'Camera height', min: 0.5, max: 2, step: 0.1, value: 1, unit: 'x' },
      { name: 'discs', label: 'Number of discs', min: 8, max: MOST_RINGS, step: 1, value: 24 },
      { name: 'discGap', label: 'Gap between discs', min: 5, max: 50, step: 1, value: 15, unit: '%' },
      { name: 'discThickness', label: 'Disc thickness', min: 0.2, max: 8, step: 0.1, value: 1, unit: 'x' },
      { name: 'discShine', label: 'Disc shine', min: 0, max: 2, step: 0.1, value: 1, unit: 'x' },
      { name: 'reflection', label: 'Orb reflection', min: 0, max: 2, step: 0.1, value: 1, unit: 'x' },
    ],
  },
];

export const controls = [...shared.filter(({ legend }) => legend !== 'Particles'), ...star];

export const settings = Object.assign(sharedSettings, defaults(star));

export const dropStyle = (length = settings.dropLength) => `${length}lvh`;
