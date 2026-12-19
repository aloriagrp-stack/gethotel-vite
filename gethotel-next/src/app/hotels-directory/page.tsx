import type { Metadata } from "next";
import HotelsDirectory from "@/pages-legacy/HotelsDirectory";
import { slugify } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Hotel Directory & Reception Desk Bank | GetHotelStays",
  description: "Browse verified hotel front desk phone numbers, direct manager contacts, and live Booking.com & MakeMyTrip rate comparisons across Delhi and top Indian destinations.",
  keywords: [
    "hotel directory",
    "delhi hotel contact numbers",
    "hotel phone numbers",
    "hotel reception desk",
    "booking com comparison",
    "makemytrip hotel comparison",
    "direct hotel contact"
  ],
  alternates: {
    canonical: "https://gethotelstays.com/en/hotels-directory/",
  },
};

async function fetchStaticHotelLinks(): Promise<Array<{ id: number; name: string; city: string; slug: string }>> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || (process.env.NODE_ENV === "production" ? "https://gethotelstays.com/api" : "http://localhost:5000/api");
  const seen = new Set<string>();
  const out: Array<{ id: number; name: string; city: string; slug: string }> = [];
  try {
    for (let page = 1; page <= 20; page++) {
      const res = await fetch(`${apiUrl}/hotels?listingType=bookable&limit=100&page=${page}`, { cache: "force-cache" });
      if (!res.ok) break;
      const json = await res.json();
      const rows = Array.isArray(json?.data) ? json.data : [];
      if (rows.length === 0) break;
      for (const h of rows) {
        if (!h?.name) continue;
        const slug = slugify(h.name);
        if (slug && !seen.has(slug)) {
          seen.add(slug);
          out.push({ id: h.id, name: h.name, city: h.city || "India", slug });
        }
      }
      if (rows.length < 100) break;
    }
  } catch (_) {}
  return out;
}

export default async function Page() {
  const hotelLinks = await fetchStaticHotelLinks();

  return (
    <>
      <HotelsDirectory />
      {hotelLinks.length > 0 && (
        <section aria-label="Verified Hotel Index" className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 pt-4 border-t border-slate-200/70">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Verified Hotel Pages Index ({hotelLinks.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
            {hotelLinks.map((h) => (
              <a
                key={h.id}
                href={`/en/hotel/${h.slug}`}
                className="text-slate-600 hover:text-brand-600 truncate py-1 transition-colors"
              >
                {h.name} ({h.city})
              </a>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
