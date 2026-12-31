import type { Metadata } from "next";
import TourPackageDetails from "@/pages-legacy/TourPackageDetails";

const PROD_API_URL = "https://gethotelstays.com/api";

function getBuildApiUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  return process.env.NODE_ENV === "production" ? PROD_API_URL : "http://localhost:5000/api";
}

let packagesCachePromise: Promise<Map<string, any>> | null = null;
let destsCachePromise: Promise<Map<string, { name: string; tourCount: number; image: string }>> | null = null;

function destSlugFromName(name: string): string {
  return `${name.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-")}-tours`;
}

async function getDestinationsMap(): Promise<Map<string, { name: string; tourCount: number; image: string }>> {
  if (destsCachePromise) return destsCachePromise;
  destsCachePromise = (async () => {
    const map = new Map<string, { name: string; tourCount: number; image: string }>();
    try {
      const res = await fetch(`${getBuildApiUrl()}/packages/destinations`, { cache: "force-cache" });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json?.data) ? json.data : [];
        for (const d of rows) {
          if (d?.name) {
            map.set(destSlugFromName(d.name), d);
          }
        }
      }
    } catch (_) {}
    return map;
  })();
  return destsCachePromise;
}

async function getPackagesMap(): Promise<Map<string, any>> {
  if (packagesCachePromise) return packagesCachePromise;
  packagesCachePromise = (async () => {
    const map = new Map<string, any>();
    try {
      const res = await fetch(`${getBuildApiUrl()}/packages?limit=250`, { cache: "force-cache" });
      if (res.ok) {
        const json = await res.json();
        const rows = Array.isArray(json?.data) ? json.data : (Array.isArray(json) ? json : []);
        for (const p of rows) {
          if (p?.slug && !map.has(p.slug)) {
            map.set(p.slug, p);
          }
        }
      }
    } catch (_) {}
    return map;
  })();
  return packagesCachePromise;
}

export async function generateStaticParams() {
  const [map, destMap] = await Promise.all([getPackagesMap(), getDestinationsMap()]);
  const seen = new Set<string>(["1"]);
  const params = [{ id: "1" }];
  for (const slug of destMap.keys()) {
    if (!seen.has(slug)) {
      seen.add(slug);
      params.push({ id: slug });
    }
  }
  for (const slug of map.keys()) {
    if (!seen.has(slug)) {
      seen.add(slug);
      params.push({ id: slug });
    }
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const [map, destMap] = await Promise.all([getPackagesMap(), getDestinationsMap()]);
  const destInfo = destMap.get(decodedId);

  if (destInfo || decodedId.endsWith("-tours")) {
    const cityName = destInfo?.name || decodedId.replace(/-tours$/, "").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    const countLabel = destInfo?.tourCount ? `${destInfo.tourCount}+ ` : "";
    const title = `Best ${cityName} Tours & Day Trips 2026 (${countLabel}Verified Experiences) | GetHotelStays`;
    const description = `Book ${countLabel}top-rated ${cityName} tours, sightseeing excursions, heritage walks & private day trips with instant confirmation and free cancellation on GetHotelStays.`;
    const canonicalUrl = `https://gethotelstays.com/en/packages/${decodedId}/`;
    return {
      title: { absolute: title },
      description,
      keywords: [
        `${cityName} tours`,
        `${cityName} sightseeing packages`,
        `best things to do in ${cityName}`,
        `${cityName} day trips`,
        "GetHotelStays packages",
      ],
      alternates: { canonical: canonicalUrl },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: "GetHotelStays",
        images: destInfo?.image ? [{ url: destInfo.image }] : undefined,
      },
    };
  }

  const pkg = map.get(decodedId);

  if (!pkg) {
    return {
      title: "Tour Package Itinerary & Booking | GetHotelStays",
      description: "Book customized tour package with verified hotels, sightseeing transfers, and 24/7 dedicated assistance.",
      alternates: { canonical: `https://gethotelstays.com/en/packages/${id === "1" ? "" : `${id}/`}` },
    };
  }

  const priceNum = Number(pkg.price || 0);
  const priceTxt = priceNum > 0 ? ` from ₹${priceNum.toLocaleString("en-IN")}` : "";
  const dest = pkg.destination || "India";
  const dur = pkg.duration || "Day Tour";
  const title = `${pkg.title} — ${dest} (${dur}) | GetHotelStays`;
  const description = (pkg.overview && String(pkg.overview).trim().length > 40)
    ? String(pkg.overview).replace(/\s+/g, " ").trim().slice(0, 155) + "..."
    : `Book ${pkg.title} in ${dest} (${dur})${priceTxt}. Verified sightseeing, instant confirmation & 24/7 assistance on GetHotelStays.`;
  const canonicalUrl = `https://gethotelstays.com/en/packages/${pkg.slug}/`;

  return {
    title: { absolute: title },
    description,
    keywords: [
      pkg.title,
      `${dest} tour packages`,
      `${dest} sightseeing`,
      `${pkg.title} price`,
      "gethotelstays packages",
    ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: "GetHotelStays",
      images: pkg.image ? [{ url: pkg.image }] : undefined,
    },
  };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);
  const [map, destMap] = await Promise.all([getPackagesMap(), getDestinationsMap()]);
  const destInfo = destMap.get(decodedId);
  const pkg = map.get(decodedId);

  const schemas: object[] = [];
  if (destInfo || decodedId.endsWith("-tours")) {
    const cityName = destInfo?.name || decodedId.replace(/-tours$/, "").replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    const canonicalUrl = `https://gethotelstays.com/en/packages/${decodedId}/`;
    schemas.push({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": `${cityName} Tours & Sightseeing Packages`,
      "description": `Explore ${destInfo?.tourCount || "verified"} guided tours, day trips, and local experiences in ${cityName}, India.`,
      "url": canonicalUrl,
    });
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gethotelstays.com/en/" },
        { "@type": "ListItem", "position": 2, "name": "Tour Packages", "item": "https://gethotelstays.com/en/packages/" },
        { "@type": "ListItem", "position": 3, "name": `${cityName} Tours`, "item": canonicalUrl },
      ],
    });
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": `What are the best tours to book in ${cityName}?`,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": `GetHotelStays lists ${destInfo?.tourCount || "multiple"} verified guided tours, heritage walks, private car excursions, and sightseeing day trips in ${cityName} with instant confirmation.`,
          },
        },
        {
          "@type": "Question",
          "name": `Do ${cityName} tour packages include free cancellation?`,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": `Yes, most ${cityName} tours and day trips on GetHotelStays offer free cancellation up to 24 hours before the scheduled start time.`,
          },
        },
      ],
    });
  } else if (pkg) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "TouristTrip",
      "name": pkg.title,
      "description": pkg.overview || `${pkg.title} in ${pkg.destination || "India"}`,
      "image": pkg.image || undefined,
      "touristType": ["Leisure", "Cultural", "Family"],
      "offers": pkg.price ? {
        "@type": "Offer",
        "priceCurrency": "INR",
        "price": String(pkg.price),
        "availability": "https://schema.org/InStock",
        "url": `https://gethotelstays.com/en/packages/${pkg.slug}/`,
      } : undefined,
    });
    schemas.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gethotelstays.com/en/" },
        { "@type": "ListItem", "position": 2, "name": "Tour Packages", "item": "https://gethotelstays.com/en/packages/" },
        { "@type": "ListItem", "position": 3, "name": pkg.title, "item": `https://gethotelstays.com/en/packages/${pkg.slug}/` },
      ],
    });
  }

  return (
    <>
      {schemas.map((s, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
      <TourPackageDetails />
    </>
  );
}
