'use client';

import React from "react";
import { useStayMode } from "@/context/StayModeContext";
import { cn } from "@/lib/utils";
import SmartSearchBar from "@/components/search/SmartSearchBar";
import { Hotel, Clock, Plane, Palmtree } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

interface HeroProps {
    title?: string;
    highlight?: string;
    transitionInterval?: number;
    stories?: any[];
    storiesLoading?: boolean;
}

export default function Hero({
    stories,
    storiesLoading = false,
}: HeroProps) {
    const { mode, setMode } = useStayMode();
    const [mounted, setMounted] = React.useState(false);
    const navigate = useNavigate();
    const { lang } = useParams();
    const langCode = lang || 'en';
    const searchBarRef = React.useRef<HTMLDivElement>(null);

    React.useEffect(() => {
        setMounted(true);
        if (typeof window !== 'undefined' && window.location.pathname.includes('/hourly')) {
            setMode('hourly');
        }
    }, [setMode]);

    const activeMode = mounted ? mode : 'nightly';

    const handleHourlyClick = () => {
        setMode('hourly');
        if (typeof window !== 'undefined') {
            const currentPath = window.location.pathname;
            const targetPath = currentPath.startsWith('/en') ? '/en/hourly' : '/hourly';
            if (currentPath !== targetPath && !currentPath.includes('/hourly')) {
                window.history.pushState(null, '', targetPath);
            }
            if (searchBarRef.current) {
                const navbarHeight = 60; // sticky navbar height
                const rect = searchBarRef.current.getBoundingClientRect();
                const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
                const targetY = scrollTop + rect.top - navbarHeight - 14;
                window.scrollTo({
                    top: Math.max(0, targetY),
                    behavior: 'smooth'
                });
            }
        }
    };

    const handleNightlyClick = () => {
        setMode('nightly');
        if (typeof window !== 'undefined') {
            const currentPath = window.location.pathname;
            const targetPath = currentPath.startsWith('/en') ? '/en' : '/';
            if (currentPath.includes('/hourly')) {
                window.history.pushState(null, '', targetPath);
            }
            const currentScroll = window.pageYOffset || document.documentElement.scrollTop;
            if (currentScroll > 30 && currentScroll < 450) {
                window.scrollTo({
                    top: 0,
                    behavior: 'smooth'
                });
            }
        }
    };

    return (
        <section className="relative z-20 flex flex-col items-center justify-start pt-6 sm:pt-10 md:justify-center md:pt-14 pb-2 sm:pb-4 md:pb-8 px-3 md:px-8">
            {/* Atmospheric Background Elements */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div 
                    className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-brand-100/30 rounded-full blur-[100px]"
                />
                <div 
                    className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-100/20 rounded-full blur-[80px]"
                />
            </div>

            <div className="relative z-10 w-full max-w-none mx-auto flex flex-col items-center text-center">

                {/* Primary Headline */}
                <div className="mb-6 md:mb-10">
                    <h2 className="text-4xl sm:text-6xl md:text-7xl lg:text-[84px] text-slate-950 font-luxury font-bold tracking-tight leading-[1.1] pb-2 flex items-center justify-center">
                        <span>
                            Where would you like to <span className="text-brand-600 italic">stay?</span>
                        </span>
                    </h2>
                </div>

                {/* Interactive Search Bar Component */}
                <div className="w-full">
                    {/* Stay Mode, Flights & Tour Packages Tabs — Tactile Skeuomorphism */}
                    {(() => {
                        const baseSkeuo = "relative w-full sm:w-auto px-4 py-2.5 md:px-5 md:py-2.5 rounded-full text-xs font-black flex items-center justify-center gap-1.5 md:gap-2 cursor-pointer border transition-all duration-150 active:translate-y-[1.5px]";
                        const inactiveSkeuo = "bg-gradient-to-b from-white via-[#f8fafc] to-[#e9eef5] text-slate-800 border-slate-300/80 border-b-slate-400/70 shadow-[inset_0_1.5px_0_#ffffff,inset_0_-2px_3px_rgba(148,163,184,0.22),0_3px_0_#cbd5e1,0_6px_12px_rgba(15,23,42,0.08)] hover:from-white hover:to-[#f1f5f9] hover:shadow-[inset_0_1.5px_0_#ffffff,inset_0_-2px_3px_rgba(148,163,184,0.18),0_4px_0_#cbd5e1,0_8px_16px_rgba(15,23,42,0.1)] active:shadow-[inset_0_2px_4px_rgba(15,23,42,0.15),0_1px_0_#cbd5e1]";
                        const nightlyActive = "bg-gradient-to-b from-[#2b3544] via-[#1a222d] to-[#0f172a] text-white border-[#334155] border-b-black shadow-[inset_0_1.5px_0_rgba(255,255,255,0.22),inset_0_-2px_3px_rgba(0,0,0,0.6),0_3px_0_#020617,0_7px_14px_rgba(15,23,42,0.28)] active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.7),0_1px_0_#020617]";
                        const hourlyActive = "bg-gradient-to-b from-[#1087e7] via-[#0369c5] to-[#0254a0] text-white border-[#3aa5f6]/70 border-b-[#064785] shadow-[inset_0_1.5px_0_rgba(255,255,255,0.45),inset_0_-2px_3px_rgba(6,71,133,0.45),0_3px_0_#064785,0_7px_16px_rgba(3,105,197,0.32)] active:shadow-[inset_0_2px_5px_rgba(6,71,133,0.6),0_1px_0_#064785]";

                        return (
                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-2.5 md:gap-3 mb-6 w-full max-w-lg sm:max-w-none mx-auto px-2 sm:px-4" suppressHydrationWarning>
                                <button
                                    type="button"
                                    suppressHydrationWarning
                                    onClick={handleNightlyClick}
                                    className={cn(baseSkeuo, activeMode === 'nightly' ? nightlyActive : inactiveSkeuo)}
                                >
                                    <Hotel suppressHydrationWarning className={cn("w-3.5 h-3.5 md:w-4 md:h-4", activeMode === 'nightly' ? "text-brand-400" : "text-slate-600")} />
                                    <span>Full Day Stay</span>
                                </button>

                                <button
                                    type="button"
                                    suppressHydrationWarning
                                    onClick={handleHourlyClick}
                                    className={cn(baseSkeuo, activeMode === 'hourly' ? hourlyActive : inactiveSkeuo)}
                                >
                                    <Clock suppressHydrationWarning className={cn("w-3.5 h-3.5 md:w-4 md:h-4", activeMode === 'hourly' ? "text-brand-100 animate-pulse" : "text-slate-600")} />
                                    <span>Hourly Stay</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate(`/${langCode}/flights`)}
                                    className={cn(baseSkeuo, inactiveSkeuo)}
                                >
                                    <Plane className="w-3.5 h-3.5 md:w-4 md:h-4 text-slate-600" />
                                    <span>Flights</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate(`/${langCode}/packages`)}
                                    className={cn(baseSkeuo, inactiveSkeuo)}
                                >
                                    <Palmtree className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-600" />
                                    <span>Tour Packages</span>
                                </button>
                            </div>
                        );
                    })()}

                    <div ref={searchBarRef} className="w-full">
                        <SmartSearchBar className="w-full" stories={stories} storiesLoading={storiesLoading} />
                    </div>
                </div>
            </div>

        </section>
    );
}
