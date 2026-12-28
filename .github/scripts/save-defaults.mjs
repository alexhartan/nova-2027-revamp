import { readFileSync, writeFileSync } from 'node:fs';

const FILE = 'src/content/defaults.json';

const [, json] = /```json\s+([\s\S]+?)\s+```/.exec(process.env.BODY ?? '') ?? [];
if (!json) throw new Error('The issue has no settings');
const { scene, settings } = JSON.parse(json);
const defaults = JSON.parse(readFileSync(FILE, 'utf8'));
if (!Object.hasOwn(defaults, scene)) throw new Error('Unknown scene');
const valid = ([name, value]) => /^[a-z][a-zA-Z0-9]*$/.test(name) && Number.isFinite(value);
if (Object.prototype.toString.call(settings) !== '[object Object]' || !Object.entries(settings).every(valid)) throw new Error('Invalid settings');
defaults[scene] = settings;
writeFileSync(FILE, `${JSON.stringify(defaults, null, 2)}\n`);
