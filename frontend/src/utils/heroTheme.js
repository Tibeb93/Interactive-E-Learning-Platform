/**
 * Shared helpers for rendering and adapting contrast to the Admin-configured Hero background.
 */

export const DEFAULT_HERO_BG = '#080c1c';

export const HERO_BG_PRESETS = [
  { label: 'Midnight Navy', value: '#080c1c' },
  { label: 'Deep Indigo', value: '#1e1b4b' },
  { label: 'Slate Dark', value: '#0f172a' },
  { label: 'Forest Dark', value: '#06281e' },
  { label: 'Light Clean', value: '#f8fafc' }
];

function parseHexLuminance(color) {
  if (typeof color !== 'string') return null;
  const trimmed = color.trim();
  const match = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;

  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }

  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function isLightHero(settings = {}) {
  const image = settings.hero_bg_image?.trim();
  if (image) return false;

  const bg = settings.hero_bg_color?.trim() || DEFAULT_HERO_BG;
  const lum = parseHexLuminance(bg);
  return lum !== null ? lum > 0.62 : false;
}

export function getHeroStyle(settings = {}) {
  const bgColor = settings.hero_bg_color?.trim() || DEFAULT_HERO_BG;
  const bgImage = settings.hero_bg_image?.trim();

  if (bgImage) {
    return {
      backgroundColor: bgColor.startsWith('#') ? bgColor : DEFAULT_HERO_BG,
      backgroundImage: `linear-gradient(180deg, rgba(8,12,28,0.72) 0%, rgba(8,12,28,0.88) 100%), url("${bgImage}")`,
      backgroundSize: 'cover',
      backgroundPosition: 'center'
    };
  }

  if (bgColor.includes('gradient(')) {
    return { backgroundImage: bgColor };
  }

  return { backgroundColor: bgColor };
}
