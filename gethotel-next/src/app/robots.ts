import type { MetadataRoute } from 'next';

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/controlhub/',
          '/.controlhub/',
          '/superadmin',
          '/partner-dashboard/',
          '/api/',
          '/booking/',
          '/bookings/',
          '/login',
          '/en/login',
          '/register',
          '/en/register',
          '/profile',
          '/en/profile',
          '/my-bookings',
          '/en/my-bookings',
          '/wishlist',
          '/en/wishlist',
        ],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'OAI-SearchBot',
          'ClaudeBot',
          'Claude-Web',
          'Google-Extended',
          'PerplexityBot',
          'Applebot-Extended',
          'Meta-ExternalAgent',
        ],
        allow: '/',
      },
    ],
    sitemap: 'https://gethotelstays.com/sitemap.xml',
  };
}
