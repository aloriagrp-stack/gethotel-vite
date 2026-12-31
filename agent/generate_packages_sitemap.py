import os
import re
import datetime
import urllib.parse
import pymysql

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(CURRENT_DIR)

def get_db():
    env_path = os.path.join(PROJECT_ROOT, "GetHotel backend", ".env")
    env = open(env_path, encoding="utf-8").read()
    m = re.search(r'DATABASE_URL=["\']?mysql://([^:]+):([^@]*)@([^:/]+):(\d+)/([^"\'\s?]+)', env)
    u, pw, h, p, db = m.groups()
    return pymysql.connect(
        host=h, port=int(p), user=urllib.parse.unquote(u),
        password=urllib.parse.unquote(pw), database=db, charset="utf8mb4"
    )

def slugify(text: str) -> str:
    clean = re.sub(r'[^a-z0-9\s-]', '', (text or '').lower()).strip()
    return re.sub(r'\s+', '-', clean)

def main():
    conn = get_db()
    with conn.cursor() as cur:
        cur.execute("SELECT DISTINCT destination FROM tour_packages WHERE is_active = 1 AND destination IS NOT NULL AND TRIM(destination) != '' ORDER BY destination")
        dests = [r[0] for r in cur.fetchall()]
        cur.execute("SELECT slug FROM tour_packages WHERE is_active = 1 AND slug IS NOT NULL AND TRIM(slug) != '' ORDER BY reviews_count DESC, id DESC")
        slugs = [r[0] for r in cur.fetchall()]
    conn.close()

    today = datetime.date.today().isoformat()
    seen = set()
    entries = []

    def add(url, freq, prio):
        if url not in seen:
            seen.add(url)
            entries.append(f"  <url>\n    <loc>{url}</loc>\n    <lastmod>{today}</lastmod>\n    <changefreq>{freq}</changefreq>\n    <priority>{prio}</priority>\n  </url>")

    add("https://gethotelstays.com/en/packages/", "daily", "0.9")
    for d in dests:
        s = slugify(d)
        if s:
            add(f"https://gethotelstays.com/en/packages/{s}-tours/", "weekly", "0.85")
    for s in slugs:
        add(f"https://gethotelstays.com/en/packages/{s}/", "weekly", "0.8")

    out_path = os.path.join(PROJECT_ROOT, "gethotel-next", "public", "sitemap-packages.xml")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
        f.write("\n".join(entries))
        f.write("\n</urlset>\n")

    print(f"Generated sitemap-packages.xml with {len(entries)} URLs ({len(dests)} destination hubs + {len(slugs)} tours)")

if __name__ == "__main__":
    main()
