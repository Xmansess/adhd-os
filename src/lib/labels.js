export const LABEL_STYLES = {
  stone:   { chip: 'bg-stone-100 text-stone-700 hover:bg-stone-200',       active: 'bg-stone-700 text-white' },
  orange:  { chip: 'bg-orange-100 text-orange-700 hover:bg-orange-200',    active: 'bg-orange-500 text-white' },
  amber:   { chip: 'bg-amber-100 text-amber-700 hover:bg-amber-200',       active: 'bg-amber-500 text-white' },
  emerald: { chip: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200', active: 'bg-emerald-500 text-white' },
  sky:     { chip: 'bg-sky-100 text-sky-700 hover:bg-sky-200',             active: 'bg-sky-500 text-white' },
  indigo:  { chip: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200',    active: 'bg-indigo-500 text-white' },
  rose:    { chip: 'bg-rose-100 text-rose-700 hover:bg-rose-200',          active: 'bg-rose-500 text-white' },
  purple:  { chip: 'bg-purple-100 text-purple-700 hover:bg-purple-200',    active: 'bg-purple-500 text-white' },
};

export const LABEL_KEYS = Object.keys(LABEL_STYLES);

export const getLabelColor = (label) => {
  if (!label) return 'stone';
  let h = 0;
  const s = label.toLowerCase();
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return LABEL_KEYS[Math.abs(h) % LABEL_KEYS.length];
};

export const cleanLabel = (raw) =>
  raw
    .trim()
    .toLowerCase()
    .replace(/^#+/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .slice(0, 24);
