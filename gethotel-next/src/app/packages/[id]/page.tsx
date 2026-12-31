import type { Metadata } from "next";
import TourPackageDetails from "@/pages-legacy/TourPackageDetails";

const PROD_API_URL = "https://gethotelstays.com/api";

function getBuildApiUrl(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  return process.env.NODE_ENV === "production" ? PROD_API_URL : "http://localhost:5000/api";
}

let packagesCachePromise: Promise<Map<string, any>> | null = null;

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
  const map = await getPackagesMap();
  const params = [{ id: "1" }];
  for (const slug of map.keys()) {
    if (slug !== "1") params.push({ id: slug });
  }
  return params;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const map = await getPackagesMap();
  const pkg = map.get(decodeURIComponent(id));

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
  const map = await getPackagesMap();
  const pkg = map.get(decodeURIComponent(id));

  const schemas: object[] = [];
  if (pkg) {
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
