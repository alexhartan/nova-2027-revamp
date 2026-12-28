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

// GitHub opens with the settings filled in. The workflow "Save the defaults" writes them to the site after the owner confirms.
const request = (page: string, scene: string, settings: object) => {
  const title = `Save defaults: ${scene}`;
  const body = `Create this issue to make these settings the default on all devices. The site updates in about two minutes.\n\n\`\`\`json\n${JSON.stringify({ scene, settings })}\n\`\`\``;
  window.open(`${page}?${new URLSearchParams({ title, body })}`, '_blank', 'noopener');
};

export const bindPanel = (panel: HTMLDetailsElement, targets: Record<string, number>[]) => {
  const form = panel.querySelector('form');
  if (!form) return;
  const { controls: scene = '', originals = '{}', published = '{}' } = panel.dataset;
  const key = `controls:${scene}`;
  const inputs = [...form.querySelectorAll('input')];
  const swatches = inputs.filter(({ type }) => type === 'color');
  const sliders = inputs.filter(({ type }) => type === 'range');
  const line = form.querySelector<HTMLElement>('[data-gradient]');
  // The defaults kept on this device count until the site publishes new ones.
  const { published: basis = '{}', ...kept } = recall(device, key);
  const preferred = basis === published ? kept : {};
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
    remember(visit, key, Object.fromEntries(inputs.filter(({ defaultValue, value }) => value !== defaultValue).map((input) => [input.name, read(input)])));
  });
  form.addEventListener('reset', () => {
    for (const input of inputs) input.value = input.defaultValue;
    apply();
    remember(visit, key, {});
  });
  save?.addEventListener('click', () => {
    const first: Record<string, number> = JSON.parse(originals);
    request(save.dataset.save ?? '', scene, Object.fromEntries(Object.entries(values).filter(([name, value]) => value !== first[name])));
    remember(device, key, { ...values, published });
    remember(visit, key, {});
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
