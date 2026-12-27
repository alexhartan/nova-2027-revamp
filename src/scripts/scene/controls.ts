export interface Control<Name extends string = string> {
  name: Name;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  unit?: 'x' | '°' | 'px' | '%' | 'vh';
  mouseOnly?: boolean;
}

// A color is one number, for example 0x11ffc3.
export interface ColorControl<Name extends string = string> {
  name: Name;
  label: string;
  value: number;
}

export interface ControlGroup<Name extends string = string> {
  legend: string;
  colors?: ColorControl<Name>[];
  controls: Control<Name>[];
}

export const defaults = <Name extends string>(groups: ControlGroup<Name>[]) =>
  Object.fromEntries(groups.flatMap(({ colors = [], controls }) => [...colors, ...controls].map(({ name, value }) => [name, value]))) as Record<Name, number>;

export const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

export const blend = (colors: string[]) => `linear-gradient(to right, ${colors.join(', ')})`;

export const display = (value: number, unit = '') => `${unit === 'x' ? value.toFixed(1) : value}${unit}`;
