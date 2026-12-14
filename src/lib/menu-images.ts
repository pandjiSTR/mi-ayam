import type { ImageMetadata } from 'astro';

const modules = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/menu/*.{avif,webp,jpg,jpeg,png,svg}',
  { eager: true },
);

const EXT_PRIORITY = ['.avif', '.webp', '.jpg', '.jpeg', '.png', '.svg'];

export function getMenuImage(key: string): ImageMetadata | null {
  for (const ext of EXT_PRIORITY) {
    const path = `/src/assets/menu/${key}${ext}`;
    const hit = modules[path];
    if (hit) return hit.default;
  }
  return null;
}
