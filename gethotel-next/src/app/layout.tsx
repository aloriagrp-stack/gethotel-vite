import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import ConditionalLayout from "@/components/layout/ConditionalLayout";
import { organizationSchema, websiteSchema, travelAgencySchema, PAGE_SEO } from "@/lib/seo";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0369c5",
};

export const metadata: Metadata = {
  metadataBase: new URL("https://gethotelstays.com"),
  referrer: "no-referrer",
  title: {
    default: PAGE_SEO.home.title,
    template: "%s",
  },
  description: PAGE_SEO.home.description,
  keywords: PAGE_SEO.home.keywords,
  authors: [{ name: "GetHotelStays" }],
  creator: "GetHotelStays",
  publisher: "GetHotelStays",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    alternateLocale: ["en_US", "en_GB", "en_AE", "en_CA", "en_AU", "en_SG"],
    url: "https://gethotelstays.com/en/",
    siteName: "GetHotelStays",
    title: PAGE_SEO.home.title,
    description: PAGE_SEO.home.description,
    images: [
      {
        url: "https://gethotelstays.com/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "GetHotelStays — Book Best Hotels & Deals in India",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    site: "@GetHotelStays",
    creator: "@GetHotelStays",
    title: PAGE_SEO.home.title,
    description: PAGE_SEO.home.description,
    images: ["https://gethotelstays.com/og-image.jpg"],
  },
  alternates: {
    canonical: "https://gethotelstays.com/en/",
    languages: {
      "en-IN": "https://gethotelstays.com/en/",
      "en-US": "https://gethotelstays.com/en/",
      "en-GB": "https://gethotelstays.com/en/",
      "en-AE": "https://gethotelstays.com/en/",
      "en-CA": "https://gethotelstays.com/en/",
      "en-AU": "https://gethotelstays.com/en/",
      "en-SG": "https://gethotelstays.com/en/",
      "x-default": "https://gethotelstays.com/en/",
    },
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.png", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: "/favicon.png",
  },
  other: {
    "google-site-verification": "M-yaXU14rnDoh4-JXkMQrwiSlWOqoo3ei2PTnrNSAFs",
    "msvalidate.01": "854D75231F8CB4CCD136C72C68768B36",
    "ahrefs-site-verification": "a22a62fecb89b0c2b8f694806a585ada2107533481fb7480bddd42eabb9489e0",
    "trustpilot-one-time-domain-verification-id": "b3b19ab6-4460-499b-a853-71461ed717a1",
    "p:domain_verify": "5af5793446d85efca8c00583c3fa9fb7",
    "geo.region": "IN",
    "geo.placename": "India",
    "geo.position": "20.5937;78.9629",
    "ICBM": "20.5937, 78.9629",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" prefix="og: https://ogp.me/ns#">
      <head>
        <meta name="referrer" content="no-referrer" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="icon" type="image/x-icon" href="/favicon.ico" sizes="any" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        {/* JSON-LD Global Schemas for Google & AEO Answer Engines */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(travelAgencySchema) }}
        />
        {/* Travelpayouts Drive Verification & Dynamic Script (Production Only) */}
        {process.env.NODE_ENV === 'production' && (
          <script
            {...{
              nowprocket: "",
              "seraph-accel-crit": "1",
            }}
            data-noptimize="1"
            data-cfasync="false"
            data-wpfc-render="false"
            data-no-defer="1"
            data-cmp-ab="2"
            dangerouslySetInnerHTML={{
              __html: `(function () {
  var script = document.createElement("script");
  script.async = 1;
  script.setAttribute("data-cmp-ab","2");
  script.src = 'https://tpembars.com/NTQ1ODM4.js?t=545838';
  document.head.appendChild(script);
})();`,
            }}
          />
        )}
      </head>
      <body className="antialiased selection:bg-brand-500 selection:text-white bg-surface text-slate-900 min-h-screen">
        {/* DataFast Analytics Tracking Script */}
        <Script
          src="https://datafa.st/js/script.js"
          data-website-id="dfid_9CrcbEm5zeZGWCLEBskQ9"
          data-domain="gethotelstays.com"
          strategy="afterInteractive"
        />
        <Providers>
          <ConditionalLayout>
            {children}
          </ConditionalLayout>
        </Providers>
      </body>
    </html>
  );
}
