"""
Viator Bulk India Tour Importer for GetHotelStays.com
Fetches tours across ALL 134 India destinations from Viator Partner API v2
using `agent/viator_all_destinations.json` with affiliate tracking (pid=P00332479)
and batch-upserts them into `tour_packages`.
"""

import os
import sys
import json
import re
import time
import urllib.request
import urllib.parse
import pymysql

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(CURRENT_DIR)
sys.path.insert(0, PROJECT_ROOT)

VIATOR_API_KEY = "aac9d0de-75fd-4270-aa9e-98bfa3bfc713"
PARTNER_ID = "P00332479"

HEADERS = {
    "exp-api-key": VIATOR_API_KEY,
    "Accept": "application/json;version=2.0",
    "Accept-Language": "en-US",
    "Content-Type": "application/json",
    "User-Agent": "GetHotelStays/1.0"
}


def get_local_db_config() -> dict:
    env_path = os.path.join(PROJECT_ROOT, "GetHotel backend", ".env")
    with open(env_path, "r", encoding="utf-8") as f:
        env_text = f.read()
    m = re.search(r'DATABASE_URL=["\']?mysql://([^:]+):([^@]*)@([^:/]+):(\d+)/([^"\'\s?]+)', env_text)
    if not m:
        raise RuntimeError("Could not parse DATABASE_URL from GetHotel backend/.env")
    user, password, host, port, db = m.groups()
    return {
        "host": host,
        "port": int(port),
        "user": urllib.parse.unquote(user),
        "password": urllib.parse.unquote(password),
        "database": db,
        "charset": "utf8mb4",
    }


def load_india_destinations() -> list:
    dest_file = os.path.join(CURRENT_DIR, "viator_all_destinations.json")
    with open(dest_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    dests = data.get("destinations", data) if isinstance(data, dict) else data
    india = [
        d for d in dests
        if str(d.get("lookupId", "")).startswith("2.723.")
    ]
    # Cities first, then states/regions, then India root (723) for top-sellers across India
    type_order = {"CITY": 0, "TOWN": 1, "VILLAGE": 2, "ISLAND": 3, "NATIONAL_PARK": 4, "REGION": 5, "STATE": 6}
    india.sort(key=lambda d: (type_order.get(d.get("type", ""), 9), d.get("name", "")))
    india.append({"destinationId": 723, "name": "India", "type": "COUNTRY"})
    return india


def create_slug(title: str, code: str) -> str:
    clean = re.sub(r'[^a-zA-Z0-9\s-]', '', title or "tour").lower().strip()
    clean = re.sub(r'\s+', '-', clean)
    clean = clean[:60].rstrip('-') or "india-tour"
    return f"{clean}-{code.lower()}"


def format_duration(dur_obj: dict) -> str:
    if not dur_obj:
        return "Full Day"
    if "fixedDurationInMinutes" in dur_obj:
        mins = dur_obj["fixedDurationInMinutes"]
        if mins >= 1440:
            days = round(mins / 1440)
            return f"{days} Days / {days - 1} Nights" if days > 1 else "1 Day"
        hrs = round(mins / 60)
        return f"{hrs} Hours" if hrs > 1 else f"{mins} Mins"
    if "variableDurationFromMinutes" in dur_obj:
        from_hrs = max(1, round(dur_obj.get("variableDurationFromMinutes", 60) / 60))
        to_hrs = max(from_hrs, round(dur_obj.get("variableDurationToMinutes", 180) / 60))
        if to_hrs >= 24:
            days = max(1, round(to_hrs / 24))
            return f"{days} Days / {days - 1} Nights" if days > 1 else "1 Day"
        return f"{from_hrs} Hours" if from_hrs == to_hrs else f"{from_hrs} - {to_hrs} Hours"
    return "Flexible Duration"


def search_products(dest_id: str, start: int = 1, count: int = 50) -> tuple:
    url = "https://api.viator.com/partner/products/search"
    payload = {
        "filtering": {"destination": str(dest_id)},
        "currency": "INR",
        "pagination": {"start": start, "count": count}
    }
    try:
        req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=HEADERS)
        with urllib.request.urlopen(req, timeout=15) as res:
            data = json.loads(res.read().decode("utf-8"))
            return data.get("products", []), int(data.get("totalCount", 0))
    except Exception as e:
        print(f"  [Warn] Search failed for dest {dest_id} (start={start}): {e}")
        return [], 0


def build_row(p: dict, dest_name: str, dest_id: str) -> tuple:
    code = p.get("productCode")
    title = (p.get("title") or f"{dest_name} Guided Experience")[:250]
    slug = create_slug(title, code)
    duration_str = format_duration(p.get("duration"))

    pricing = p.get("pricing") or {}
    from_price = pricing.get("summary", {}).get("fromPrice", 2499.0)
    price_val = max(499, round(float(from_price)))
    orig_price = round(price_val * 1.25)

    reviews = p.get("reviews") or {}
    rating = round(float(reviews.get("combinedAverageRating") or 4.8), 1)
    rev_count = int(reviews.get("totalReviews") or 45)

    flags = p.get("flags") or []
    if "LIKELY_TO_SELL_OUT" in flags:
        badge = "Trending"
    elif rating >= 4.9 and rev_count >= 100:
        badge = "Top Rated"
    elif "private" in title.lower():
        badge = "Private Luxury"
    else:
        badge = "Bestseller"

    images = p.get("images") or []
    image_urls = []
    for img in images:
        variants = img.get("variants") or []
        if variants:
            hi_res = max(variants, key=lambda v: v.get("width", 0))
            if hi_res.get("url"):
                image_urls.append(hi_res["url"])

    cover_image = image_urls[0] if image_urls else "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1080&q=85"
    gallery_json = json.dumps(image_urls[:8])

    overview = (p.get("description") or f"Explore the best of {dest_name} with verified local guides, seamless pickup, and instant confirmation.")[:4000]
    inclusions_json = json.dumps([
        "Verified Local Tour Guide",
        "Instant Confirmation",
        f"{dest_name} Sightseeing Experience",
        "24/7 GetHotelStays Travel Support"
    ])
    exclusions_json = json.dumps([
        "Personal Expenses & Tips",
        "Optional Add-ons Not Specified"
    ])
    itinerary_json = json.dumps([
        {"day": "Day 1", "title": f"{dest_name}: {title[:120]}", "description": overview[:300]}
    ])

    prod_url = p.get("productUrl") or f"https://www.viator.com/tours/{dest_name.replace(' ', '-')}/{slug}/d{dest_id}-{code}?mcid=42383&pid={PARTNER_ID}&medium=api&api_version=2.0"
    if "pid=" not in prod_url:
        sep = "&" if "?" in prod_url else "?"
        prod_url += f"{sep}pid={PARTNER_ID}"

    return (
        title, slug, dest_name, duration_str, price_val, orig_price, "20% OFF",
        rating, rev_count, badge, "Instant Confirmation", "Guided Tour / Transfers", cover_image, gallery_json,
        overview, inclusions_json, exclusions_json, itinerary_json, prod_url, code
    )


def import_all_india_viator_tours(use_live: bool = False, pages_per_top_dest: int = 3):
    if use_live:
        from agent.google_maps_enricher import LIVE_DB
        db_cfg = LIVE_DB
        target_label = "LIVE_DB"
    else:
        db_cfg = get_local_db_config()
        target_label = f"LOCAL_DB ({db_cfg['database']})"

    india_dests = load_india_destinations()
    print("=" * 72)
    print(f"GETHOTELSTAYS BULK VIATOR INDIA IMPORTER -> {target_label}")
    print(f"India destinations found: {len(india_dests)} | Partner ID: {PARTNER_ID}")
    print("=" * 72)

    insert_sql = """
        INSERT INTO tour_packages (
            title, slug, destination, duration, price, original_price, discount_percent,
            rating, reviews_count, badge, included_stay, transport, image, gallery,
            overview, inclusions, exclusions, itinerary, booking_url, viator_code, is_active
        ) VALUES (
            %s, %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s, 1
        )
        ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            destination = VALUES(destination),
            duration = VALUES(duration),
            price = VALUES(price),
            original_price = VALUES(original_price),
            rating = VALUES(rating),
            reviews_count = VALUES(reviews_count),
            badge = VALUES(badge),
            image = VALUES(image),
            gallery = VALUES(gallery),
            overview = VALUES(overview),
            booking_url = VALUES(booking_url),
            viator_code = VALUES(viator_code),
            is_active = 1;
    """

    conn = pymysql.connect(**db_cfg)
    seen_codes = set()
    total_upserted = 0

    try:
        with conn.cursor() as cur:
            for idx, d in enumerate(india_dests, 1):
                dest_id = str(d["destinationId"])
                dest_name = d["name"]
                if dest_name == "New Delhi":
                    dest_name = "Delhi"

                dest_rows = []
                # Fetch up to pages_per_top_dest * 50 for major hubs / India root, 1 page (50) for smaller towns
                max_pages = pages_per_top_dest if dest_id in ("723", "804", "4547", "4627", "5106", "4594", "953", "22015", "964", "22306") else 1

                for p_idx in range(max_pages):
                    start = p_idx * 50 + 1
                    products, total_avail = search_products(dest_id, start=start, count=50)
                    if not products:
                        break
                    for p in products:
                        code = p.get("productCode")
                        if not code or code in seen_codes:
                            continue
                        seen_codes.add(code)
                        dest_rows.append(build_row(p, dest_name, dest_id))
                    if start + 50 > total_avail:
                        break
                    time.sleep(0.15)

                if dest_rows:
                    cur.executemany(insert_sql, dest_rows)
                    conn.commit()
                    total_upserted += len(dest_rows)
                    print(f"[{idx}/{len(india_dests)}] {dest_name} (d{dest_id}): +{len(dest_rows)} unique tours (Total saved: {total_upserted})")
                else:
                    print(f"[{idx}/{len(india_dests)}] {dest_name} (d{dest_id}): 0 new tours")
                time.sleep(0.15)
    finally:
        conn.close()

    print("=" * 72)
    print(f"DONE! Total unique Viator India tours upserted: {total_upserted}")
    print("=" * 72)


if __name__ == "__main__":
    use_live = "--live" in sys.argv
    import_all_india_viator_tours(use_live=use_live)
