export type LanguageShare = { name: string; share: number };

const colors = new Map([
  ['Astro', '#ff5a03'],
  ['C', '#8192a3'],
  ['C++', '#f34b7d'],
  ['C#', '#64a838'],
  ['CSS', '#a382dd'],
  ['Go', '#00add8'],
  ['HTML', '#e34c26'],
  ['Java', '#b07219'],
  ['JavaScript', '#f1e05a'],
  ['Jupyter Notebook', '#da5b0b'],
  ['Lua', '#7866cb'],
  ['Python', '#4f90c3'],
  ['Rust', '#dea584'],
  ['Shell', '#89e051'],
  ['Swift', '#f05138'],
  ['TypeScript', '#3178c6'],
  ['Other', '#909090'],
]);

export function languageColor(name: string, index: number) {
  return colors.get(name) ?? `hsl(${(index * 137 + 32) % 360} 60% 57%)`;
}

export function isLanguageShareList(data: unknown): data is LanguageShare[] {
  if (!Array.isArray(data) || data.length === 0 || data.length > 7) return false;
  const valid = data.every((entry) => entry && typeof entry.name === 'string' && entry.name.trim().length > 0
    && typeof entry.share === 'number' && entry.share > 0 && entry.share <= 100);
  return valid && Math.abs(data.reduce((total, entry) => total + entry.share, 0) - 100) < .05;
}
