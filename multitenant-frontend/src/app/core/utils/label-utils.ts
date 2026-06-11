const LABEL_PALETTE = [
  '#6366f1', '#8b5cf6', '#3b82f6', '#06b6d4', '#10b981',
  '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7',
  '#14b8a6', '#0ea5e9', '#6b7280', '#84cc16', '#22d3ee',
];
export { LABEL_PALETTE };

const labelColorCache = new Map<string, string>();

export function getLabelColor(name: string): string {
  const cached = labelColorCache.get(name);
  if (cached) return cached;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const color = LABEL_PALETTE[Math.abs(hash) % LABEL_PALETTE.length];
  labelColorCache.set(name, color);
  return color;
}

const COLOR_DELIM = '||';

export function parseLabel(label: string): { name: string; color: string } {
  const idx = label.indexOf(COLOR_DELIM);
  if (idx !== -1) {
    return { name: label.slice(0, idx), color: label.slice(idx + COLOR_DELIM.length) };
  }
  return { name: label, color: getLabelColor(label) };
}

export function labelStyle(label: string) {
  const { color } = parseLabel(label);
  return {
    background: color + '18',
    color,
    borderColor: color + '40',
  };
}

export function labelName(label: string): string {
  return parseLabel(label).name;
}

export function encodeLabel(name: string, color?: string): string {
  if (color) return name + COLOR_DELIM + color;
  return name;
}
