import type { MetadataRoute } from 'next';
import { absoluteUrl, PUBLIC_SITEMAP_PATHS } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_SITEMAP_PATHS.map((path) => ({
    url: absoluteUrl(path),
  }));
}
