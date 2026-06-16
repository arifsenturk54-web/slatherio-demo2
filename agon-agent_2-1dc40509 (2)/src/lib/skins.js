// Visual definitions for built-in / fallback skins. Market items override via DB.
export const SKIN_DEFS = {
  default: { name: 'Standart', color: '#39d98a', color2: '#1f9d6b', pattern: 'solid' },
};

export function skinStyle(key, marketItems = []) {
  const found = marketItems.find((m) => m.item_key === key);
  if (found) return { color: found.color || '#39d98a', color2: found.color2 || found.color || '#1f9d6b', pattern: found.pattern || 'solid', name: found.name };
  return SKIN_DEFS[key] || SKIN_DEFS.default;
}
