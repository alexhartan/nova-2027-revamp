import { bindCarousel } from './carousel';
import { dropStyle } from './controls';
import { bindKpi } from './kpi';
import { bindMission } from './mission';
import type { Orb } from './orb';

export const bindText = (section: HTMLElement, orb: Orb) => {
  const drawSteps = bindCarousel(section, orb);
  const drawMission = bindMission(section, orb);
  const drawKpi = bindKpi(section, orb);
  const stretch = () => section.style.setProperty('--drop', dropStyle());
  stretch();
  return () => {
    stretch();
    drawSteps();
    drawMission();
    drawKpi();
  };
};
