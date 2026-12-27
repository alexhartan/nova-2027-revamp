import { controls as orb } from '../orb/controls';
import type { ControlGroup } from '../scene/controls';
import { controls as waves } from '../waves/controls';

const legends = ['Waves', 'Wave colors', 'Light', 'Orb', 'Surface'];

export const controls: ControlGroup[] = legends.map((legend) => {
  const groups: ControlGroup[] = [...waves, ...orb].filter((group) => group.legend === legend);
  return {
    legend,
    colors: groups.flatMap(({ colors = [] }) => colors),
    controls: groups.flatMap((group) => group.controls.filter(({ name }) => name !== 'endAngle')),
  };
});
