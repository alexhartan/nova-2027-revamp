import { blend, display, hex } from './controls';

const SAVED_NOTICE = 1600;
const FOLDS_KEY = 'controls:folds';

const visit = () => sessionStorage;
const device = () => localStorage;

const recall = (storage: () => Storage, key: string): Record<string, unknown> => {
  try {
    return JSON.parse(storage().getItem(key) ?? '{}');
  } catch {
    return {};
  }
};

const remember = (storage: () => Storage, key: string, value: object) => {
  try {
    storage().setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

const read = (input: HTMLInputElement) => (input.type === 'color' ? parseInt(input.value.slice(1), 16) : input.valueAsNumber);

const written = (input: HTMLInputElement, value: number) => (input.type === 'color' ? hex(value) : `${value}`);

export const bindPanel = (panel: HTMLDetailsElement, targets: Record<string, number>[]) => {
  const form = panel.querySelector('form');
  if (!form) return;
  const key = `controls:${panel.dataset.controls}`;
  const inputs = [...form.querySelectorAll('input')];
  const swatches = inputs.filter(({ type }) => type === 'color');
  const sliders = inputs.filter(({ type }) => type === 'range');
  const line = form.querySelector<HTMLElement>('[data-gradient]');
  const preferred = recall(device, key);
  const saved = { ...preferred, ...recall(visit, key) };
  const save = form.querySelector<HTMLButtonElement>('[data-save]');
  let notice = 0;

  const values: Record<string, number> = {};

  const apply = () => {
    for (const input of inputs) values[input.name] = read(input);
    line?.style.setProperty('--gradient', blend(swatches.map(({ value }) => value)));
    for (const slider of sliders) {
      const value = slider.valueAsNumber;
      const shown = display(value, slider.dataset.unit);
      slider.style.setProperty('--fill', `${((value - +slider.min) / (+slider.max - +slider.min)) * 100}%`);
      slider.setAttribute('aria-valuetext', shown);
      const readout = slider.parentElement?.querySelector('[data-readout]');
      if (readout) readout.textContent = shown;
    }
    for (const target of targets) Object.assign(target, values);
  };

  for (const input of inputs) {
    const [standard, last] = [preferred[input.name], saved[input.name]];
    if (typeof standard === 'number') input.defaultValue = written(input, standard);
    if (typeof last === 'number') input.value = written(input, last);
  }
  apply();

  form.addEventListener('input', () => {
    apply();
    remember(visit, key, values);
  });
  form.addEventListener('reset', () => {
    for (const input of inputs) input.value = input.defaultValue;
    apply();
    remember(visit, key, {});
  });
  save?.addEventListener('click', () => {
    if (!remember(device, key, values)) return;
    for (const input of inputs) input.defaultValue = input.value;
    save.dataset.saved = '';
    clearTimeout(notice);
    notice = window.setTimeout(() => delete save.dataset.saved, SAVED_NOTICE);
  });
  const folds = [...form.querySelectorAll<HTMLDetailsElement>('[data-fold]')];
  const unfolded = recall(visit, FOLDS_KEY);
  for (const fold of folds) {
    const name = fold.dataset.fold ?? '';
    fold.open = unfolded[name] === true;
    fold.addEventListener('toggle', () => remember(visit, FOLDS_KEY, { ...recall(visit, FOLDS_KEY), [name]: fold.open }));
  }
  form.addEventListener('submit', (event) => event.preventDefault());
};
