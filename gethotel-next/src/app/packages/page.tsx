import type { Metadata } from "next";
import TourPackages from "@/pages-legacy/TourPackages";

export const metadata: Metadata = {
  title: "India Tours, Excursions & Sightseeing Packages 2026 | GetHotelStays",
  description:
    "Explore 3,265+ verified India tours, Taj Mahal sunrise day trips, Golden Triangle circuits, Goa cruises, Kerala backwaters & heritage walks across 131 Indian destinations with free cancellation.",
  keywords: [
    "India tour packages",
    "Taj Mahal day tour from Delhi",
    "Golden Triangle tour India",
    "Jaipur sightseeing tours",
    "Goa water sports and cruises",
    "Kerala backwater houseboat tour",
    "Varanasi Ganga Aarti tour",
    "GetHotelStays tours",
  ],
  alternates: {
    canonical: "https://gethotelstays.com/en/packages/",
  },
  openGraph: {
    title: "India Tours, Excursions & Sightseeing Packages | GetHotelStays",
    description:
      "Discover 3,265+ curated tours, day trips & cultural experiences across 131 Indian cities with instant confirmation & free cancellation.",
    url: "https://gethotelstays.com/en/packages/",
    siteName: "GetHotelStays",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "India Tours & Sightseeing Packages | GetHotelStays",
    description: "Explore 3,265+ verified India tours & day trips with free cancellation.",
  },
};

const TOP_HUB_SLUGS = [
  { name: "Delhi Tours", slug: "delhi-tours" },
  { name: "Agra Tours", slug: "agra-tours" },
  { name: "Jaipur Tours", slug: "jaipur-tours" },
  { name: "Goa Tours", slug: "goa-tours" },
  { name: "Kerala Tours", slug: "kerala-tours" },
  { name: "Udaipur Tours", slug: "udaipur-tours" },
  { name: "Varanasi Tours", slug: "varanasi-tours" },
  { name: "Mumbai Tours", slug: "mumbai-tours" },
  { name: "Amritsar Tours", slug: "amritsar-tours" },
  { name: "Rishikesh Tours", slug: "rishikesh-tours" },
  { name: "Jodhpur Tours", slug: "jodhpur-tours" },
  { name: "Leh Ladakh Tours", slug: "leh-tours" },
];

export default function Page() {
  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "name": "India Tours, Excursions & Sightseeing Packages",
      "description":
        "Verified day trips, monument tours, heritage walks, and multi-day excursions across 131 Indian destinations on GetHotelStays.",
      "url": "https://gethotelstays.com/en/packages/",
      "isPartOf": {
        "@type": "WebSite",
        "name": "GetHotelStays",
        "url": "https://gethotelstays.com/en/",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "name": "Top India Tour Destinations",
      "itemListElement": TOP_HUB_SLUGS.map((d, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": d.name,
        "url": `https://gethotelstays.com/en/packages/${d.slug}/`,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gethotelstays.com/en/" },
        { "@type": "ListItem", "position": 2, "name": "India Tour Packages", "item": "https://gethotelstays.com/en/packages/" },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How many India tour packages are available on GetHotelStays?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "GetHotelStays offers over 3,265 verified day tours, monument skip-the-line passes, heritage walks, and multi-day excursions across 131 Indian destinations including Delhi, Agra, Jaipur, Goa, Kerala, Udaipur, Varanasi, and Ladakh.",
          },
        },
        {
          "@type": "Question",
          "name": "Do India tours on GetHotelStays include free cancellation?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "Yes. Most guided tours and day trips on GetHotelStays feature instant confirmation and free cancellation up to 24 hours before departure.",
          },
        },
        {
          "@type": "Question",
          "name": "What are the most popular tour circuits in India?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "The Golden Triangle (Delhi, Agra Taj Mahal & Jaipur), Kerala Backwaters & Munnar, Goa Beaches & Cruises, Varanasi Ganga Aarti, Udaipur Palaces, and Ladakh expeditions are among the most popular tours in India.",
          },
        },
        {
          "@type": "Question",
          "name": "Can I book hourly or full-day hotels along with India tours?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text":
              "Yes. Travelers can book verified 3-hour, 6-hour, 12-hour, or full-day hotel stays across India on GetHotelStays alongside their sightseeing tours.",
          },
        },
      ],
    },
  ];

  return (
    <>
      {schemas.map((s, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }}
        />
      ))}
      <TourPackages />
    </>
  );
}
