const u = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
export default () => ({ rules: { userAgent: '*', disallow: ['/admin', '/dashboard', '/api/'] }, sitemap: u + '/sitemap.xml' });
