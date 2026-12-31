'use client';

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, Clock } from "lucide-react";
import Image from "@/components/common/Image";
import { useStayMode } from "@/context/StayModeContext";

const TOP_DESTINATIONS = [
    {
        name: "Delhi",
        image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?q=80&w=800&auto=format&fit=crop",
        url: "/delhi-hotels",
    },
    {
        name: "Delhi Airport",
        image: "https://images.unsplash.com/photo-1542296332-2e4473faf563?q=80&w=800&auto=format&fit=crop",
        url: "/hotels-near-delhi-airport",
    },
    {
        name: "Connaught Place",
        image: "https://images.unsplash.com/photo-1592635196078-9fdc757f27f4?q=80&w=800&auto=format&fit=crop",
        url: "/hotels-in-connaught-place-delhi",
    },
    {
        name: "Jaipur",
        image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?q=80&w=800&auto=format&fit=crop",
        url: "/jaipur-hotels",
    },
    {
        name: "Manali",
        image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?q=80&w=800&auto=format&fit=crop",
        url: "/manali-hotels",
    },
    {
        name: "Udaipur",
        image: "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?q=80&w=800&auto=format&fit=crop",
        url: "/udaipur-hotels",
    },
    {
        name: "Shimla",
        image: "https://images.unsplash.com/photo-1597074866923-dc0589150358?q=80&w=800&auto=format&fit=crop",
        url: "/shimla-hotels",
    },
];

const DEFAULT_HOURLY_DESTINATIONS = [
    {
        name: "Delhi Airport (Aerocity)",
        image: "https://images.unsplash.com/photo-1542296332-2e4473faf563?q=80&w=800&auto=format&fit=crop",
        url: "/hotels-near-delhi-airport?stayType=hourly",
    },
    {
        name: "Connaught Place",
        image: "https://images.unsplash.com/photo-1592635196078-9fdc757f27f4?q=80&w=800&auto=format&fit=crop",
        url: "/hotels-in-connaught-place-delhi?stayType=hourly",
    },
    {
        name: "Gurgaon Cyber City",
        image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=800&auto=format&fit=crop",
        url: "/hotels?city=Gurgaon&stayType=hourly",
    },
    {
        name: "Mumbai Airport (T2)",
        image: "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?q=80&w=800&auto=format&fit=crop",
        url: "/hotels?city=Mumbai&stayType=hourly",
    },
    {
        name: "Bangalore Hub",
        image: "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?q=80&w=800&auto=format&fit=crop",
        url: "/hotels?city=Bangalore&stayType=hourly",
    },
    {
        name: "Jaipur City Center",
        image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?q=80&w=800&auto=format&fit=crop",
        url: "/hotels?city=Jaipur&stayType=hourly",
    },
];

const cleanDestinationName = (name?: string) => {
    if (!name) return "";
    return name.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{FE0F}]/gu, '').trim();
};

const formatDestinationImage = (img?: string) => {
    if (!img) return "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=800&auto=format&fit=crop";
    if (img.startsWith("http://") || img.startsWith("https://") || img.startsWith("data:")) return img;
    if (img.startsWith("/uploads/")) return `/api${img}`;
    return img;
};

export default function ExploreByDestinations({ 
    destinations, 
    hourlyDestinations, 
    loading = false 
}: { 
    destinations?: any[], 
    hourlyDestinations?: any[], 
    loading?: boolean 
}) {
    const { mode } = useStayMode();
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => {
        setMounted(true);
    }, []);

    const isHourly = (mounted ? mode : 'nightly') === 'hourly';

    const displayDestinations = isHourly
        ? (hourlyDestinations && hourlyDestinations.length > 0 ? hourlyDestinations : DEFAULT_HOURLY_DESTINATIONS)
        : (destinations && destinations.length > 0 ? destinations : TOP_DESTINATIONS);

    const getDestinationUrl = (dest: any, index: number) => {
        if (dest.url) {
            let finalUrl = dest.url;
            if (dest.linkedHotelIds && dest.linkedHotelIds.length > 0 && !finalUrl.includes("destination_index=")) {
                finalUrl = finalUrl.includes("?") ? `${finalUrl}&destination_index=${index}` : `${finalUrl}?destination_index=${index}`;
            }
            if (isHourly && !finalUrl.includes("stayType=")) {
                return finalUrl.includes("?") ? `${finalUrl}&stayType=hourly` : `${finalUrl}?stayType=hourly`;
            }
            return finalUrl;
        }
        const n = (dest.name || '').toLowerCase().trim();
        const stayQuery = isHourly ? '?stayType=hourly' : '';
        if (["goa", "jaipur", "manali", "shimla", "udaipur", "delhi"].includes(n)) {
            return `/${n}-hotels${stayQuery}`;
        }
        const ampStayQuery = isHourly ? '&stayType=hourly' : '';
        if (dest.linkedHotelIds && dest.linkedHotelIds.length > 0) {
            return `/hotels?destination_index=${index}&city=${encodeURIComponent(dest.name || '')}${ampStayQuery}`;
        }
        return `/hotels?city=${encodeURIComponent(dest.name || '')}${stayQuery}`;
    };

    return (
        <section className="pt-1 sm:pt-3 md:pt-6 pb-12 bg-transparent overflow-hidden">
            {/* Section Header: Aligned with the standard site container */}
            <div className="w-full max-w-7xl mx-auto px-4 md:px-8">
                <div className="flex items-start sm:items-end justify-between mb-4 sm:mb-6 md:mb-8 gap-3">
                    <div className="flex-1 min-w-0">
                        <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-tight">
                            {isHourly ? "Hourly Stay Destinations" : "Destinations"}
                        </h2>
                    </div>

                    <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 sm:gap-3 shrink-0">
                        {isHourly && (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black text-blue-600 bg-slate-100 border border-white/80 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.9),2px_2px_5px_rgba(0,0,0,0.07),-2px_-2px_5px_rgba(255,255,255,0.95)] whitespace-nowrap">
                                <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0 stroke-[2.5]" />
                                <span>3, 6 & 12 Hrs</span>
                            </span>
                        )}

                        <Link
                            to={isHourly ? "/hotels?stayType=hourly" : "/hotels"}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-brand-600 transition-colors shrink-0"
                        >
                            <span>View all</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </div>

            {/* Destinations Cards: Full-width carousel hooked to container margin at rest, open on scroll */}
            <div 
                className="w-full flex overflow-x-auto gap-4 sm:gap-5 pb-4 pt-1 px-4 sm:px-6 md:px-0 scroll-pl-4 sm:scroll-pl-6 md:scroll-pl-0 no-scrollbar snap-x snap-mandatory scroll-smooth"
                style={{ WebkitOverflowScrolling: 'touch' }}
            >
                {/* Desktop Hook Spacer: Holds first card aligned with header at rest, scrolls away freely */}
                <div 
                    className="shrink-0 hidden md:block snap-start pointer-events-none"
                    style={{ width: 'calc(max(2rem, (100vw - 80rem) / 2 + 2rem) - 1.25rem)' }}
                />

                {loading ? (
                    Array.from({ length: 4 }).map((_, idx) => (
                        <div 
                            key={`dest-skeleton-${idx}`} 
                            className="relative w-[260px] sm:w-[270px] md:w-[280px] shrink-0 aspect-[3/3.9] snap-start rounded-[24px] overflow-hidden bg-slate-100/90 border border-slate-200/50 p-4 sm:p-5 flex flex-col justify-end animate-pulse" 
                        >
                            <div className="space-y-2.5">
                                <div className="h-4.5 w-28 bg-slate-200 rounded-lg" />
                                <div className="h-8 w-full bg-slate-200/60 rounded-xl" />
                            </div>
                        </div>
                    ))
                ) : (
                    displayDestinations.map((dest: any, idx: number) => {
                        const name = cleanDestinationName(dest.name);

                        return (
                            <Link
                                key={dest.name || idx}
                                to={getDestinationUrl(dest, idx)}
                                className="group/card relative w-[260px] sm:w-[270px] md:w-[280px] shrink-0 aspect-[3/3.9] snap-start rounded-[28px] overflow-hidden isolate shadow-[0_6px_24px_rgba(0,0,0,0.08)] block bg-neutral-900 border border-black/10 [transform:translateZ(0)]"
                            >
                                {/* Full Bleed Image */}
                                <Image
                                    src={formatDestinationImage(dest.image)}
                                    alt={name}
                                    fill
                                    className="object-cover"
                                />

                                {/* Hazy Bottom Frosted Glass Blur */}
                                <div 
                                    className="absolute inset-x-0 bottom-0 h-[52%] backdrop-blur-md pointer-events-none"
                                    style={{
                                        maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.5) 25%, black 60%, black 100%)',
                                        WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.5) 25%, black 60%, black 100%)'
                                    }}
                                />

                                {/* Atmospheric Natural Dark Gradient Overlay */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 via-50% to-transparent pointer-events-none" />

                                {/* Destination Info & CTA Card Container */}
                                <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4.5 text-white flex flex-col justify-end z-10">
                                    {/* Destination Title */}
                                    <h3 className="text-lg sm:text-xl font-black text-white leading-tight drop-shadow-md">
                                        <span>{name}</span>
                                    </h3>

                                    {/* Pill-Shaped Full Liquid Glassmorphism Explore Button with Water-Droplet Pop */}
                                    <div className="liquid-pill relative overflow-hidden mt-3 sm:mt-3.5 w-full py-2 sm:py-2.5 pl-4 pr-2 bg-gradient-to-b from-white/[0.24] via-white/[0.11] to-white/[0.04] backdrop-blur-2xl backdrop-saturate-200 border border-white/35 rounded-full flex items-center justify-between text-white text-[11px] sm:text-xs font-bold tracking-wide shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.65),inset_0_-2px_6px_rgba(255,255,255,0.16),0_10px_28px_rgba(0,0,0,0.32)] transition-all duration-300 group-hover/card:border-white/60 group-hover/card:from-white/[0.32] group-hover/card:via-white/[0.16] group-hover/card:to-white/[0.08] active:scale-95">
                                        {/* Specular top liquid sheen */}
                                        <span className="pointer-events-none absolute inset-x-3 top-0.5 h-[1px] rounded-full bg-gradient-to-r from-transparent via-white/80 to-transparent opacity-80" />
                                        {/* Expanding water droplet ripple on hover */}
                                        <span className="liquid-ripple pointer-events-none absolute right-2 w-7 h-7 rounded-full bg-white/40 opacity-0" />
                                        <span className="relative z-10 drop-shadow-sm font-semibold tracking-normal">Explore Now</span>
                                        <div className="relative z-10 w-6 h-6 sm:w-6.5 sm:h-6.5 rounded-full bg-white/25 border border-white/45 flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.7),0_2px_8px_rgba(0,0,0,0.2)] transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/card:scale-110 group-hover/card:translate-x-0.5 group-hover/card:bg-white/35">
                                            <ChevronRight className="w-3.5 h-3.5 text-white stroke-[2.5]" />
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        );
                    })
                )}

                {/* Right Edge Spacer so last card has clean margin on full scroll */}
                <div 
                    className="shrink-0 pointer-events-none"
                    style={{ width: 'max(1rem, calc((100vw - 80rem) / 2 + 2rem))' }}
                />
            </div>
        </section>
    );
}
