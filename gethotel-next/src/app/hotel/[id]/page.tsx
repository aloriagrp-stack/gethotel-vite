import type { Metadata } from "next";
import ClientHotelDetailsPage from "@/pages-legacy/HotelDetails";
import { allDelhiHotels } from "@/lib/delhiHotelsHelper";
import { slugify } from "@/lib/utils";

const PROD_API_URL = "https://gethotelstays.com/api";

function getBuildApiUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  return process.env.NODE_ENV === "production" ? PROD_API_URL : "http://localhost:5000/api";
}

// Module-level build cache so generateStaticParams, generateMetadata, and Page share ~9 API calls instead of 1,600+
let bookableCachePromise: Promise<Map<string, any>> | null = null;

async function getBookableHotelsMap(): Promise<Map<string, any>> {
  if (bookableCachePromise) return bookableCachePromise;
  bookableCachePromise = (async () => {
    const map = new Map<string, any>();
    const apiUrl = getBuildApiUrl();
    try {
      for (let page = 1; page <= 20; page++) {
        const res = await fetch(`${apiUrl}/hotels?listingType=bookable&limit=100&page=${page}`, {
          cache: "force-cache",
        });
        if (!res.ok) break;
        const json = await res.json();
        const rows = Array.isArray(json?.data) ? json.data : [];
        if (rows.length === 0) break;
        for (const h of rows) {
          if (!h?.name) continue;
          const slug = slugify(h.name);
          if (slug && !map.has(slug)) {
            map.set(slug, h);
          }
        }
        if (rows.length < 100) break;
      }
    } catch (_) {}
    return map;
  })();
  return bookableCachePromise;
}

export async function generateStaticParams() {
  const map = await getBookableHotelsMap();
  const params = [{ id: "1" }];
  for (const slug of map.keys()) {
    if (slug !== "1") params.push({ id: slug });
  }
  return params;
}

async function resolveHotelForBuild(id: string): Promise<any | null> {
  if (id === "1") return null;
  const map = await getBookableHotelsMap();
  const decoded = decodeURIComponent(id).trim();
  const cleanSlug = slugify(decoded);

  if (map.has(cleanSlug)) return map.get(cleanSlug);
  if (map.has(decoded)) return map.get(decoded);

  try {
    const apiUrl = getBuildApiUrl();
    const res = await fetch(`${apiUrl}/hotels/${encodeURIComponent(decoded)}`, { next: { revalidate: 3600 } });
    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data) return json.data;
    }
  } catch (_) {}

  const staticMatch = (allDelhiHotels as any[]).find((h: any) =>
    String(h.id) === decoded ||
    slugify(h.name) === cleanSlug ||
    slugify(h.name).includes(cleanSlug) ||
    cleanSlug.includes(slugify(h.name))
  );
  return staticMatch || null;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const hotel = await resolveHotelForBuild(id);

  let formattedName = hotel?.name || (id ? id.replace(/-/g, " ").replace(/\b\w/g, l => l.toUpperCase()) : `Hotel #${id}`);
  let city = hotel?.city || "India";
  let isDirectory = hotel?.listingType === "directory";
  let contactPhone = hotel?.contactPhone || "";

  const title = isDirectory
    ? `${formattedName}, ${city} — Verified Contact Number, Phone & Rates | GetHotelStays`
    : `${formattedName}, ${city} — Best Price Booking, Rooms & Deals | GetHotelStays`;

  const phoneSnippet = contactPhone ? ` (Phone: ${contactPhone})` : "";
  const description = isDirectory
    ? `Direct contact phone number${phoneSnippet}, email & reception address for ${formattedName}, ${city}. Call front desk directly or compare live Booking.com & MMT deals on GetHotelStays.`
    : `Book ${formattedName} in ${city} online with 12% deposit or Pay at Hotel. Verified property, couple-friendly, instant confirmation & 24/7 support on GetHotelStays.`;

  const canonicalSlug = hotel?.name ? slugify(hotel.name) : id;
  const canonicalUrl = `https://gethotelstays.com/en/hotel/${canonicalSlug}/`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    keywords: [
      formattedName,
      `${formattedName} contact number`,
      `${formattedName} phone number`,
      `${formattedName} address`,
      `${formattedName} booking`,
      `${formattedName} booking.com`,
      `${formattedName} makemytrip`,
      `${formattedName} price`,
      `${city} hotels`,
      "gethotelstays"
    ],
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "GetHotelStays",
    }
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const initialHotel = await resolveHotelForBuild(id);

  let hotelSchema = null;
  if (initialHotel) {
    hotelSchema = {
      "@context": "https://schema.org",
      "@type": "Hotel",
      "name": initialHotel.name,
      "description": initialHotel.description || `Stay at ${initialHotel.name} in ${initialHotel.city || 'Delhi, India'}. Best rates, verified amenities and flexible check-in on GetHotelStays.`,
      "image": initialHotel.thumbnail || (Array.isArray(initialHotel.images) ? initialHotel.images[0] : null),
      "telephone": initialHotel.contactPhone || "+91-800-GETHOTEL",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": initialHotel.address || initialHotel.city || "Delhi",
        "addressLocality": initialHotel.city || "Delhi",
        "addressCountry": "IN"
      },
      "priceRange": initialHotel.pricePerNight ? `₹${initialHotel.pricePerNight}` : "₹999 - ₹4,999",
      "starRating": {
        "@type": "Rating",
        "ratingValue": initialHotel.starRating || 4
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": initialHotel.guestRating || 4.5,
        "reviewCount": initialHotel.reviewCount || 48,
        "bestRating": "5",
        "worstRating": "1"
      }
    };
  }

  return (
    <>
      {hotelSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(hotelSchema) }}
        />
      )}
      <ClientHotelDetailsPage hotelId={id} initialHotel={initialHotel} />
    </>
  );
}
