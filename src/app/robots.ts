import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/env';

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/tai-khoan', '/don-hang', '/thanh-toan', '/gio-hang', '/cai-dat'] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
