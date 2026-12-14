const fs = require('fs');
const path = require('path');

const slugify = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '');
};

const DEFAULT_PRICE = 1;

function loadDelhiConfig() {
    try {
        const nextCfg = path.join(__dirname, '..', '..', 'gethotel-next', 'src', 'data', 'delhiSeoConfig.json');
        const viteCfg = path.join(__dirname, '..', '..', 'old stack', 'GetHotel-Vite', 'src', 'data', 'delhiSeoConfig.json');
        const cfgPath = fs.existsSync(nextCfg) ? nextCfg : viteCfg;
        return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    } catch (err) {
        console.warn('[sitemap] delhiSeoConfig.json not found — skipping Delhi SEO pages:', err.message);
        return null;
    }
}

function effectivePrice(hotel) {
    if (typeof hotel.pricePerNight === 'number' && hotel.pricePerNight > DEFAULT_PRICE) return hotel.pricePerNight;
    if (Array.isArray(hotel.rooms) && hotel.rooms.length > 0) {
        let min = null;
        for (const room of hotel.rooms) {
            if (typeof room?.pricePerNight === 'number' && room.pricePerNight > DEFAULT_PRICE) {
                min = min === null ? room.pricePerNight : Math.min(min, room.pricePerNight);
            }
        }
        if (min !== null) return min;
    }
    return null;
}

function maxOccupancy(hotel) {
    if (!Array.isArray(hotel.rooms) || hotel.rooms.length === 0) return null;
    let max = null;
    for (const room of hotel.rooms) {
        if (typeof room?.maxOccupancy === 'number') max = max === null ? room.maxOccupancy : Math.max(max, room.maxOccupancy);
    }
    return max;
}

function parseList(value) {
    if (!value) return '';
    if (Array.isArray(value)) return value.join(' ').toLowerCase();
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed.join(' ').toLowerCase() : String(parsed).toLowerCase();
        } catch (e) {
            return value.toLowerCase();
        }
    }
    return String(value).toLowerCase();
}

function amenityText(hotel) {
    const dining = typeof hotel.dining === 'string' ? hotel.dining.toLowerCase() : '';
    return [parseList(hotel.amenities), parseList(hotel.mainAmenities), dining].join(' ');
}

function matchesDelhiPage(hotel, page) {
    if (page.type === 'hub') return true;
    if (page.categoryMatch) {
        const cm = page.categoryMatch;
        if (cm.priceMax !== undefined) {
            const p = effectivePrice(hotel);
            if (p === null || p > cm.priceMax) return false;
        }
        if (cm.starMin !== undefined) {
            if (typeof hotel.starRating !== 'number' || hotel.starRating < cm.starMin) return false;
        }
        if (cm.roomOccupancyMin !== undefined) {
            const o = maxOccupancy(hotel);
            if (o === null || o < cm.roomOccupancyMin) return false;
        }
        if (Array.isArray(cm.amenityKeywords) && cm.amenityKeywords.length > 0) {
            const text = amenityText(hotel);
            if (!cm.amenityKeywords.some((k) => text.includes(String(k).toLowerCase()))) return false;
        }
        return true;
    }
    const patterns = Array.isArray(page.matchPatterns) ? page.matchPatterns : [];
    if (patterns.length === 0) return true;
    const text = `${hotel.city || ''} ${hotel.address || ''}`.toLowerCase();
    return patterns.some((p) => text.includes(String(p).toLowerCase()));
}

async function generateSitemap(prisma) {
    try {
        if (!prisma) {
            const { PrismaClient } = require('@prisma/client');
            prisma = new PrismaClient();
        }
        console.log('[sitemap] Fetching active hotels from database...');
        const hotels = await prisma.hotel.findMany({
            where: { isActive: true },
            select: { id: true, name: true, updatedAt: true }
        });
        
        console.log(`[sitemap] Found ${hotels.length} active hotels in database.`);
        
        // Dynamic search for sitemap.xml path
        const searchPaths = [
            path.join(__dirname, '..', '..', 'public_html', 'sitemap.xml'),
            '/home/vgyuvmpi/public_html/sitemap.xml',
            path.join(__dirname, '..', '..', 'gethotel-next', 'public', 'sitemap.xml'),
            path.join(__dirname, '..', '..', 'old stack', 'GetHotel-Vite', 'public', 'sitemap.xml')
        ];
        
        let sitemapPath = '';
        for (const p of searchPaths) {
            if (fs.existsSync(p)) {
                sitemapPath = p;
                break;
            }
        }
        
        if (!sitemapPath) {
            console.warn('[sitemap] Warning: sitemap.xml template not found in search paths. Using local fallback.');
            sitemapPath = path.join(__dirname, '..', '..', 'gethotel-next', 'public', 'sitemap.xml');
            
            // If even local directory doesn't exist, create directory recursively
            const dir = path.dirname(sitemapPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            
            // Create a basic sitemap if it completely doesn't exist
            if (!fs.existsSync(sitemapPath)) {
                const initialXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>`;
                fs.writeFileSync(sitemapPath, initialXml, 'utf8');
            }
        }
        
        console.log(`[sitemap] Updating sitemap at: ${sitemapPath}`);
        
        // Read existing sitemap content
        let originalSitemap = fs.readFileSync(sitemapPath, 'utf8');
        
        const urlsetOpen = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
        const urlsetClose = '</urlset>';
        
        const toEnUrl = (rawUrl) => {
            try {
                const u = new URL(rawUrl);
                let p = u.pathname || '/';
                if (!p.startsWith('/en/') && p !== '/en') {
                    p = p === '/' ? '/en/' : `/en${p}`;
                }
                return `${u.origin}${p}`;
            } catch (_) {
                return rawUrl;
            }
        };

        // Extract all non-hotel, non-package URLs deduplicated via Set
        const urlRegex = /<url>([\s\S]*?)<\/url>/g;
        let match;
        const baseUrls = [];
        const seenLocs = new Set();

        const pushUniqueUrl = (loc, lastmod, changefreq, priority) => {
            const finalLoc = toEnUrl(loc);
            if (seenLocs.has(finalLoc)) return;
            seenLocs.add(finalLoc);
            baseUrls.push(`  <url>\n    <loc>${finalLoc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>`);
        };

        while ((match = urlRegex.exec(originalSitemap)) !== null) {
            const urlBlock = match[0];
            if (urlBlock.includes('/hotel/') || urlBlock.includes('/packages/')) continue;
            const locM = urlBlock.match(/<loc>(.*?)<\/loc>/);
            if (!locM) continue;
            const lmM = urlBlock.match(/<lastmod>(.*?)<\/lastmod>/);
            const cfM = urlBlock.match(/<changefreq>(.*?)<\/changefreq>/);
            const prM = urlBlock.match(/<priority>(.*?)<\/priority>/);
            pushUniqueUrl(
                locM[1].trim(),
                lmM ? lmM[1].trim() : '2026-12-14',
                cfM ? cfM[1].trim() : 'daily',
                prM ? prM[1].trim() : '0.80'
            );
        }
        
        // Append dynamic hotel URLs (canonical /en/hotel/<slug>)
        hotels.forEach(h => {
            const slug = slugify(h.name);
            if (!slug) return;
            const date = h.updatedAt ? new Date(h.updatedAt).toISOString().split('T')[0] : '2026-12-14';
            pushUniqueUrl(`https://gethotelstays.com/en/hotel/${slug}`, date, 'daily', '0.90');
        });

        // Append dynamic Tour Package URLs
        try {
            const today = new Date().toISOString().split('T')[0];
            const pkgRows = await prisma.$queryRawUnsafe(`SELECT slug, updated_at FROM tour_packages WHERE is_active = 1`);
            if (Array.isArray(pkgRows) && pkgRows.length > 0) {
                pkgRows.forEach(p => {
                    const pDate = p.updated_at ? new Date(p.updated_at).toISOString().split('T')[0] : today;
                    pushUniqueUrl(`https://gethotelstays.com/en/packages/${p.slug}`, pDate, 'weekly', '0.90');
                });
                console.log(`[sitemap] Added ${pkgRows.length} tour package URLs to sitemap.`);
            }
        } catch (pkgErr) {
            console.warn('[sitemap] Tour packages sitemap fetch notice:', pkgErr.message);
        }

        // Delhi SEO ecosystem pages — inventory-gated indexability (live DB)
        const delhiConfig = loadDelhiConfig();
        if (delhiConfig && delhiConfig.hub && Array.isArray(delhiConfig.pages)) {
            const delhiHotels = await prisma.hotel.findMany({
                where: { isActive: true, city: { contains: 'Delhi' } },
                select: {
                    id: true, name: true, city: true, address: true,
                    pricePerNight: true, starRating: true,
                    amenities: true, mainAmenities: true, dining: true,
                    room: { select: { pricePerNight: true, maxOccupancy: true } }
                }
            });

            const today = new Date().toISOString().split('T')[0];
            const delhiEntries = [];
            const allPages = [{ ...delhiConfig.hub, slug: '' }, ...delhiConfig.pages];

            for (const page of allPages) {
                const count = page.slug === ''
                    ? delhiHotels.length
                    : delhiHotels.filter((h) => matchesDelhiPage(h, page)).length;
                const required = Number(page.requiredInventory) || 0;
                if (required <= 0 || count >= required) {
                    const urlPath = page.slug ? `/hotels/delhi/${page.slug}` : '/hotels/delhi';
                    const priority = page.slug
                        ? String(page.priority === 1 ? 0.9 : page.priority === 2 ? 0.8 : 0.7)
                        : String(delhiConfig.hub.sitemapPriority || '0.95');
                    delhiEntries.push({ url: `https://gethotelstays.com${urlPath}`, urlPath, priority, lastmod: today });
                }
            }

            if (delhiEntries.length > 0) {
                for (const entry of delhiEntries) {
                    pushUniqueUrl(entry.url, entry.lastmod, 'weekly', entry.priority);
                }

                const manifest = {
                    generated: today,
                    totalHotels: delhiHotels.length,
                    pages: delhiEntries.map((e) => ({ url: e.urlPath, priority: e.priority }))
                };
                const manifestPaths = [
                    path.join(path.dirname(sitemapPath), 'delhi-indexable.json'),
                    path.join(__dirname, '..', '..', 'GetHotel-Vite', 'public', 'delhi-indexable.json')
                ];
                for (const mp of manifestPaths) {
                    try {
                        fs.writeFileSync(mp, JSON.stringify(manifest, null, 2), 'utf8');
                        console.log(`[sitemap] Delhi SEO manifest written: ${mp}`);
                    } catch (e) {
                        console.warn(`[sitemap] Could not write manifest to ${mp}:`, e.message);
                    }
                }
                console.log(`[sitemap] Added ${delhiEntries.length} inventory-gated Delhi SEO page URLs (of ${allPages.length} configured).`);
            }
        }
        
        // Reassemble the sitemap.xml
        const newSitemap = `<?xml version="1.0" encoding="UTF-8"?>\n${urlsetOpen}\n${baseUrls.join('\n')}\n${urlsetClose}\n`;
        
        fs.writeFileSync(sitemapPath, newSitemap, 'utf8');
        console.log(`[sitemap] Successfully updated sitemap.xml with ${hotels.length} hotel URLs!`);
    } catch (err) {
        console.error('[sitemap] Failed to update sitemap:', err);
    }
}

module.exports = { generateSitemap };
