'use client';
import React, { useState, useEffect, useRef, useCallback } from "react";
import SEOHead from "@/components/common/SEOHead";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLocale } from "@/context/LocaleContext";
import {
    MapPin, Clock, Star, Hotel, Car, X, CheckCircle2,
    Search, ChevronRight, Sparkles, ArrowRight, ShieldCheck, Filter,
    Heart, ChevronLeft, Image as ImageIcon, Volume2, VolumeX,
    Compass, Eye, Play, Pause, SlidersHorizontal, ChevronDown, Calendar
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { packageApi } from "@/lib/api";

// SEO Slug Helper
export function createPackageSlug(title: string): string {
    if (!title) return "tour-package";
    return title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
}

export interface DestinationStory {
    id?: string;
    name: string;
    slug?: string;
    tagline: string;
    image: string;
    storyImage: string;
    highlights: string[];
    startingPrice: string;
    badge?: string;
    tourCountText: string;
}

// Curated Instagram Destination Stories Data (Without "All")
const DEFAULT_DESTINATION_STORIES: DestinationStory[] = [
    {
        name: "Delhi",
        slug: "delhi-tours",
        tagline: "Capital Heritage & Mughal Grandeur",
        image: "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Red Fort & Jama Masjid", "Qutub Minar & Humayun's Tomb", "Chandni Chowk Food Trail"],
        startingPrice: "₹18,999",
        badge: "Heritage Hub",
        tourCountText: "6 Packages Available"
    },
    {
        name: "Agra",
        slug: "agra-tours",
        tagline: "The City of Taj & Mughal Wonders",
        image: "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Taj Mahal Sunrise Tour", "Historic Agra Fort", "Mehtab Bagh Sunset Views"],
        startingPrice: "₹18,999",
        badge: "Wonder of World",
        tourCountText: "5 Packages Available"
    },
    {
        name: "Jaipur",
        slug: "jaipur-tours",
        tagline: "The Royal Pink City of Forts & Palaces",
        image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Amber Fort Jeep Ride", "Hawa Mahal & City Palace", "Johari Bazaar Royal Shopping"],
        startingPrice: "₹18,999",
        badge: "Royal Rajasthan",
        tourCountText: "8 Packages Available"
    },
    {
        name: "Udaipur",
        slug: "udaipur-tours",
        tagline: "Romantic City of Lakes & Royal Haveli",
        image: "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1603262110263-fb0112e7cc33?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Lake Pichola Sunset Boat Cruise", "Grand City Palace Complex", "Bagore Ki Haveli Folk Show"],
        startingPrice: "₹27,999",
        badge: "Venice of East",
        tourCountText: "4 Packages Available"
    },
    {
        name: "Jodhpur",
        slug: "jodhpur-tours",
        tagline: "The Sun City & Mighty Mehrangarh Fort",
        image: "https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1506461883276-594a12b11cf3?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Mehrangarh Fort Panorama", "Jaswant Thada Royal Cenotaph", "Blue City Heritage Walking Tour"],
        startingPrice: "₹21,999",
        badge: "Blue City",
        tourCountText: "3 Packages Available"
    },
    {
        name: "Jaisalmer",
        slug: "jaisalmer-tours",
        tagline: "The Golden City & Thar Desert Safaris",
        image: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Sam Sand Dunes Camel Safari", "Living Golden Fort Exploration", "Cultural Folk Music Camp"],
        startingPrice: "₹21,999",
        badge: "Desert Safari",
        tourCountText: "3 Packages Available"
    },
    {
        name: "Ranthambore",
        slug: "ranthambore-tours",
        tagline: "Wild Royal Bengal Tiger Safaris",
        image: "https://images.unsplash.com/photo-1575550959106-5a7defe28b56?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1575550959106-5a7defe28b56?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Open 4x4 Jeep Tiger Safari", "Historic Ranthambore Fort", "Wildlife Nature Photography"],
        startingPrice: "₹26,499",
        badge: "Tiger Reserve",
        tourCountText: "2 Packages Available"
    },
    {
        name: "Mount Abu",
        slug: "mount-abu-tours",
        tagline: "Oasis Hill Station & Dilwara Temples",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Intricate Dilwara Marble Temples", "Nakki Lake Boating", "Sunset Point & Guru Shikhar"],
        startingPrice: "₹34,999",
        badge: "Hill Station",
        tourCountText: "2 Packages Available"
    },
    {
        name: "Bikaner",
        slug: "bikaner-tours",
        tagline: "Desert Citadels & Camel Breeding Hub",
        image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=400&q=80",
        storyImage: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1080&q=85",
        highlights: ["Junagarh Fort & Museum", "Karni Mata Temple", "Laxmi Niwas Royal Palace"],
        startingPrice: "₹28,999",
        badge: "Heritage Haven",
        tourCountText: "2 Packages Available"
    }
];

export default function TourPackages() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { langCode } = useLocale();
    const urlQuery = searchParams.get("q") || "";
    const urlDest = searchParams.get("destination") || "";
    const urlDate = searchParams.get("date") || "";
    const isSearchResultsView = Boolean(urlQuery || urlDest || urlDate);
    const [packages, setPackages] = useState<any[]>([]);
    const [packagesLoading, setPackagesLoading] = useState<boolean>(true);
    const [loadingMore, setLoadingMore] = useState<boolean>(false);
    const [totalCount, setTotalCount] = useState<number>(0);
    const [catalogTotal, setCatalogTotal] = useState<number>(3265);
    const [allDestinations, setAllDestinations] = useState<Array<{ name: string; tourCount: number; image: string }>>([]);
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [hasMore, setHasMore] = useState<boolean>(false);

    const [destinationStories, setDestinationStories] = useState<DestinationStory[]>(() => {
        if (typeof window === 'undefined') return DEFAULT_DESTINATION_STORIES;
        try {
            const saved = localStorage.getItem("ghs_admin_tour_destinations_v4");
            if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed.filter(item => item.name !== "All");
                }
            }
        } catch (e) {}
        return DEFAULT_DESTINATION_STORIES;
    });

    const [filterConfig, setFilterConfig] = useState<{ showFilterLine: boolean; filterTags: string[] }>(() => {
        if (typeof window === 'undefined') return { showFilterLine: true, filterTags: ["All", "Bestseller", "Trending", "Super Saver", "Top Rated"] };
        const saved = localStorage.getItem("ghs_admin_tour_filter_config");
        return saved ? JSON.parse(saved) : { showFilterLine: true, filterTags: ["All", "Bestseller", "Trending", "Super Saver", "Top Rated"] };
    });

    const [searchQuery, setSearchQuery] = useState("");
    const [travelDate, setTravelDate] = useState("");
    const [isCalendarOpen, setIsCalendarOpen] = useState(false);
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const [tourSuggestions, setTourSuggestions] = useState<any[]>([]);
    const [suggestionsLoading, setSuggestionsLoading] = useState(false);
    const searchBoxRef = useRef<HTMLFormElement | null>(null);
    const [heroSlide, setHeroSlide] = useState(0);
    const [selectedDestination, setSelectedDestination] = useState("All");
    const [selectedFilterTag, setSelectedFilterTag] = useState("All");
    const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc" | "rating">("featured");
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    // Instagram Story Modal State
    const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
    const [storyProgress, setStoryProgress] = useState(0);
    const [isStoryPaused, setIsStoryPaused] = useState(false);
    const storyTimerRef = useRef<NodeJS.Timeout | null>(null);
    const packagesGridRef = useRef<HTMLDivElement | null>(null);

    // Wishlist Heart Toggle state
    const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

    // Card Gallery Image Index State per Package ID
    const [activeImageIndices, setActiveImageIndices] = useState<Record<string, number>>({});

    const toggleWishlist = (e: React.MouseEvent, pkgId: string | number) => {
        e.preventDefault();
        e.stopPropagation();
        setWishlist(prev => ({ ...prev, [pkgId]: !prev[pkgId] }));
    };

    const handlePrevImage = (e: React.MouseEvent, pkgId: string | number, maxPhotos: number) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveImageIndices(prev => {
            const current = prev[pkgId] || 0;
            const nextIdx = current === 0 ? maxPhotos - 1 : current - 1;
            return { ...prev, [pkgId]: nextIdx };
        });
    };

    const handleNextImage = (e: React.MouseEvent, pkgId: string | number, maxPhotos: number) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveImageIndices(prev => {
            const current = prev[pkgId] || 0;
            const nextIdx = (current + 1) % maxPhotos;
            return { ...prev, [pkgId]: nextIdx };
        });
    };

    // Fetch real tour packages from backend API (paginated + server-side filtered)
    const loadPackagesPage = useCallback(async (pageNum: number, append: boolean) => {
        if (append) {
            setLoadingMore(true);
        } else {
            setPackagesLoading(true);
        }
        try {
            localStorage.removeItem("ghs_admin_tour_packages");
        } catch (e) {}

        try {
            const params: Record<string, string> = {
                page: String(pageNum),
                limit: "48",
            };
            if (selectedDestination !== "All") params.destination = selectedDestination;
            if (selectedFilterTag !== "All") params.tag = selectedFilterTag;
            if (searchQuery.trim()) params.search = searchQuery.trim();

            const res = await packageApi.getPackages(params);
            if (res && res.success && Array.isArray(res.data)) {
                setPackages(prev => (append ? [...prev, ...res.data] : res.data));
                const nextTotal = typeof res.total === "number" ? res.total : res.data.length;
                setTotalCount(nextTotal);
                if (!selectedDestination || selectedDestination === "All") {
                    if (!searchQuery.trim() && selectedFilterTag === "All" && nextTotal > 0) {
                        setCatalogTotal(nextTotal);
                    }
                }
                setCurrentPage(pageNum);
                setHasMore(Boolean(res.hasMore));
            }
        } catch (err) {
            console.error("Failed to load tour packages:", err);
        } finally {
            setPackagesLoading(false);
            setLoadingMore(false);
        }
    }, [selectedDestination, selectedFilterTag, searchQuery]);

    useEffect(() => {
        const slideTimer = setInterval(() => {
            setHeroSlide(prev => (prev + 1) % 3);
        }, 5500);
        return () => clearInterval(slideTimer);
    }, []);

    // Close search suggestions & calendar popover on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
                setIsSearchOpen(false);
                setIsCalendarOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Debounced live tour suggestions from API
    useEffect(() => {
        const q = searchQuery.trim();
        if (q.length < 2) {
            setTourSuggestions([]);
            setSuggestionsLoading(false);
            return;
        }
        setSuggestionsLoading(true);
        const timer = setTimeout(async () => {
            try {
                const res = await packageApi.getPackages({ search: q, limit: "6", page: "1" });
                if (res && res.success && Array.isArray(res.data)) {
                    setTourSuggestions(res.data);
                }
            } catch (_) {
                // Ignore transient suggestion errors
            } finally {
                setSuggestionsLoading(false);
            }
        }, 180);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const goToSearchPage = useCallback((opts: { q?: string; destination?: string; date?: string }) => {
        const sp = new URLSearchParams();
        if (opts.q && opts.q.trim()) sp.set("q", opts.q.trim());
        if (opts.destination && opts.destination !== "All") sp.set("destination", opts.destination);
        if (opts.date) sp.set("date", opts.date);
        const qs = sp.toString();
        setIsSearchOpen(false);
        setIsCalendarOpen(false);
        navigate(qs ? `/${langCode}/packages?${qs}` : `/${langCode}/packages`);
        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    }, [langCode, navigate]);

    // Sync URL search params into local filter state
    useEffect(() => {
        setSearchQuery(urlQuery);
        setSelectedDestination(urlDest || "All");
        setTravelDate(urlDate);
    }, [urlQuery, urlDest, urlDate]);

    useEffect(() => {
        if (!isSearchResultsView) {
            // Fetch catalog total + all distinct destinations with photos for homepage
            packageApi.getPackages({ page: "1", limit: "1" }).then((res: any) => {
                if (res && typeof res.total === "number" && res.total > 0) setCatalogTotal(res.total);
            }).catch(() => {});
            packageApi.getDestinations().then((res: any) => {
                if (res && res.success && Array.isArray(res.data)) {
                    setAllDestinations(res.data);
                }
            }).catch(() => {});
            return;
        }
        const t = setTimeout(() => {
            loadPackagesPage(1, false);
        }, searchQuery.trim() ? 250 : 0);
        return () => clearTimeout(t);
    }, [isSearchResultsView, loadPackagesPage, searchQuery]);

    // Filter packages matching search query, selected destination & filter tag
    const filteredPackages = packages.filter(pkg => {
        const title = (pkg.title || "").toLowerCase();
        const dest = (pkg.destination || "").toLowerCase();
        const badge = (pkg.badge || "").toLowerCase();

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            if (!title.includes(q) && !dest.includes(q) && !badge.includes(q)) {
                return false;
            }
        }

        if (selectedDestination !== "All") {
            const d = selectedDestination.toLowerCase();
            if (d === "himachal") {
                const isHimachal = dest.includes("shimla") || dest.includes("manali") || dest.includes("dharamsala") || title.includes("shimla") || title.includes("manali") || title.includes("himachal");
                if (!isHimachal) return false;
            } else if (d === "kerala") {
                const isKerala = dest.includes("kochi") || dest.includes("munnar") || dest.includes("thekkady") || dest.includes("kerala") || title.includes("kerala");
                if (!isKerala) return false;
            } else if (d === "rajasthan") {
                const isRajasthan = dest.includes("jaipur") || dest.includes("udaipur") || dest.includes("jodhpur") || dest.includes("jaisalmer") || dest.includes("bikaner") || dest.includes("ranthambore") || title.includes("rajasthan");
                if (!isRajasthan) return false;
            } else if (d === "south india") {
                const isSouth = dest.includes("bengaluru") || dest.includes("chennai") || dest.includes("mysore") || dest.includes("hampi") || dest.includes("kochi") || dest.includes("hyderabad") || dest.includes("madurai") || dest.includes("pondicherry");
                if (!isSouth) return false;
            } else if (!title.includes(d) && !dest.includes(d)) {
                return false;
            }
        }

        if (selectedFilterTag !== "All") {
            const tag = selectedFilterTag.toLowerCase();
            if (!badge.includes(tag)) return false;
        }

        return true;
    });

    const sortedPackages = [...filteredPackages].sort((a, b) => {
        if (sortBy === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
        if (sortBy === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
        if (sortBy === "rating") return Number(b.rating || 0) - Number(a.rating || 0);
        return 0;
    });

    // Handle Story Next / Previous
    const handleNextStory = useCallback(() => {
        if (activeStoryIndex === null) return;
        if (activeStoryIndex < destinationStories.length - 1) {
            setActiveStoryIndex(prev => (prev !== null ? prev + 1 : 0));
            setStoryProgress(0);
        } else {
            setActiveStoryIndex(null);
            setStoryProgress(0);
        }
    }, [activeStoryIndex, destinationStories.length]);

    const handlePrevStory = useCallback(() => {
        if (activeStoryIndex === null) return;
        if (activeStoryIndex > 0) {
            setActiveStoryIndex(prev => (prev !== null ? prev - 1 : 0));
            setStoryProgress(0);
        } else {
            setStoryProgress(0);
        }
    }, [activeStoryIndex]);

    // Story Auto-Progress Timer (5 seconds per slide)
    useEffect(() => {
        const slideTimer = setInterval(() => {
            setHeroSlide(prev => (prev + 1) % 3);
        }, 5500);
        return () => clearInterval(slideTimer);
    }, []);

    // Close search suggestions & calendar popover on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
                setIsSearchOpen(false);
                setIsCalendarOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    // Debounced live tour suggestions from API
    useEffect(() => {
        const q = searchQuery.trim();
        if (q.length < 2) {
            setTourSuggestions([]);
            setSuggestionsLoading(false);
            return;
        }
        setSuggestionsLoading(true);
        const timer = setTimeout(async () => {
            try {
                const res = await packageApi.getPackages({ search: q, limit: "6", page: "1" });
                if (res && res.success && Array.isArray(res.data)) {
                    setTourSuggestions(res.data);
                }
            } catch (_) {
                // Ignore transient suggestion errors
            } finally {
                setSuggestionsLoading(false);
            }
        }, 180);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    useEffect(() => {
        if (activeStoryIndex === null || isStoryPaused) {
            if (storyTimerRef.current) clearInterval(storyTimerRef.current);
            return;
        }

        const interval = 50; // update every 50ms
        const step = (interval / 5000) * 100; // 5000ms duration

        storyTimerRef.current = setInterval(() => {
            setStoryProgress(prev => {
                if (prev >= 100) {
                    handleNextStory();
                    return 0;
                }
                return prev + step;
            });
        }, interval);

        return () => {
            if (storyTimerRef.current) clearInterval(storyTimerRef.current);
        };
    }, [activeStoryIndex, isStoryPaused, handleNextStory]);

    // Handle Explore Click in Story Modal - Navigates to dedicated destination tours page
    const handleExploreFromStory = (story: DestinationStory) => {
        setActiveStoryIndex(null);
        const destSlug = story.slug || `${story.name.toLowerCase()}-tours`;
        navigate(`/${langCode}/packages/${destSlug}`);
    };

    const currentStory = activeStoryIndex !== null ? destinationStories[activeStoryIndex] : null;

    return (
        <div className="min-h-screen bg-white pb-24 font-sans text-slate-900">
            <SEOHead
                title="India Tours, Excursions & Sightseeing Packages | GetHotelStays"
                description="Explore 3,200+ handpicked India tours, day trips & cultural experiences across Delhi, Agra, Jaipur, Goa, Kerala, Udaipur, Varanasi & 135+ destinations."
            />

            {/* 1. VIATOR-STYLE BRIGHT FULL-BLEED HERO BANNER (HOMEPAGE ONLY) */}
            {!isSearchResultsView && (
            <>
            <section className="relative z-30 bg-slate-200 text-white min-h-[380px] sm:min-h-[430px] flex flex-col justify-center">
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    {[
                        "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=1920&q=90",
                        "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1920&q=90",
                        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1920&q=90",
                    ].map((imgUrl, idx) => (
                        <img
                            key={imgUrl}
                            src={imgUrl}
                            alt="India Travel Experiences"
                            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                                heroSlide === idx ? "opacity-100" : "opacity-0"
                            }`}
                        />
                    ))}
                    {/* Ultra-light subtle radial scrim only behind text — NO heavy black layer */}
                    <div className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/20 to-black/15" />
                </div>

                <div className="relative z-20 max-w-3xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16 text-center space-y-5">
                    <div className="space-y-2">
                        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.45)]">
                            Discover India, Your Way
                        </h1>
                        <p className="text-sm sm:text-base font-medium text-white/95 drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
                            Explore {catalogTotal.toLocaleString("en-IN")}+ curated tours, heritage walks &amp; local escapes.
                        </p>
                    </div>

                    {/* Liquid Glassmorphism Search Bar + Live Suggestions & Custom Calendar */}
                    <form
                        ref={searchBoxRef}
                        onSubmit={(e) => {
                            e.preventDefault();
                            goToSearchPage({
                                q: searchQuery.trim() || undefined,
                                destination: !searchQuery.trim() ? "Delhi" : undefined,
                                date: travelDate || undefined,
                            });
                        }}
                        className="relative max-w-2xl mx-auto"
                    >
                        <div className="relative overflow-hidden rounded-full p-1.5 sm:p-2 bg-gradient-to-b from-white/[0.34] via-white/[0.20] to-white/[0.10] backdrop-blur-md backdrop-saturate-200 border border-white/55 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.85),inset_0_-2px_8px_rgba(255,255,255,0.18),0_18px_42px_rgba(0,0,0,0.28)] flex items-center text-left">
                            <span className="pointer-events-none absolute inset-x-8 top-0.5 h-[1px] rounded-full bg-gradient-to-r from-transparent via-white/90 to-transparent" />

                            <div className="relative z-10 flex-1 pl-3.5 sm:pl-5 pr-3 py-1 min-w-0 flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-full bg-white/20 border border-white/40 flex items-center justify-center shrink-0">
                                    <MapPin className="w-4 h-4 text-white" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <label className="block text-[10px] font-bold uppercase tracking-wider text-white/85 leading-tight drop-shadow-xs">
                                        Destination or Tour
                                    </label>
                                    <div className="flex items-center gap-1.5">
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onFocus={() => {
                                                setIsSearchOpen(true);
                                                setIsCalendarOpen(false);
                                            }}
                                            onChange={(e) => {
                                                setSearchQuery(e.target.value);
                                                setIsSearchOpen(true);
                                            }}
                                            placeholder="Taj Mahal, Jaipur, Goa, Kerala..."
                                            className="w-full text-xs sm:text-sm text-white placeholder:text-white/75 font-semibold bg-transparent outline-none truncate drop-shadow-xs"
                                        />
                                        {searchQuery && (
                                            <button
                                                type="button"
                                                onClick={() => setSearchQuery("")}
                                                className="text-white/75 hover:text-white cursor-pointer shrink-0"
                                                aria-label="Clear search"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <button
                                type="submit"
                                aria-label="Search tours"
                                className="relative z-10 liquid-pill px-5 sm:px-7 h-10 sm:h-11 rounded-full bg-gradient-to-b from-[#3aa5f6]/90 via-[#0369c5]/90 to-[#0254a0]/95 border border-white/50 shadow-[inset_0_1.5px_1px_rgba(255,255,255,0.65),0_6px_18px_rgba(3,105,197,0.45)] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
                            >
                                <Search className="w-4 h-4 stroke-[2.5]" />
                                <span className="hidden sm:inline">Explore</span>
                            </button>
                        </div>

                        {/* Live Search Suggestions Dropdown */}
                        {isSearchOpen && (() => {
                            const popularCities = [
                                "Delhi", "Agra", "Jaipur", "Goa", "Kerala", "Udaipur", "Varanasi",
                                "Rishikesh", "Mumbai", "Amritsar", "Ladakh", "Shimla", "Manali",
                                "Jodhpur", "Jaisalmer", "Kochi", "Munnar", "Darjeeling", "Hampi", "Pondicherry"
                            ];
                            const qLower = searchQuery.trim().toLowerCase();
                            const matchedCities = qLower
                                ? popularCities.filter(c => c.toLowerCase().includes(qLower)).slice(0, 5)
                                : popularCities.slice(0, 6);

                            return (
                                <div className="absolute left-0 right-0 top-full mt-2.5 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-slate-200/80 p-3 text-left z-50 max-h-[380px] overflow-y-auto">
                                    {matchedCities.length > 0 && (
                                        <div className="mb-2">
                                            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                {qLower ? "Matching Destinations" : "Popular Destinations"}
                                            </p>
                                            <div className="flex flex-wrap gap-1.5 px-2 pt-1 pb-1">
                                                {matchedCities.map(city => (
                                                    <button
                                                        key={city}
                                                        type="button"
                                                        onClick={() => goToSearchPage({ destination: city, date: travelDate || undefined })}
                                                        className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#0369c5] text-slate-800 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                                    >
                                                        <MapPin className="w-3 h-3" />
                                                        <span>{city}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {qLower.length >= 2 && (
                                        <div className="border-t border-slate-100 pt-2 mt-1">
                                            <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                {suggestionsLoading ? "Searching tours..." : "Matching Tours & Experiences"}
                                            </p>
                                            {!suggestionsLoading && tourSuggestions.length === 0 ? (
                                                <p className="px-2.5 py-2 text-xs text-slate-500">
                                                    Press Explore to search all tours for &ldquo;{searchQuery}&rdquo;
                                                </p>
                                            ) : (
                                                <div className="space-y-1">
                                                    {tourSuggestions.map((item) => (
                                                        <button
                                                            key={item.id || item.slug}
                                                            type="button"
                                                            onClick={() => {
                                                                setIsSearchOpen(false);
                                                                navigate(`/${langCode}/packages/${item.slug || item.id}`);
                                                            }}
                                                            className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-slate-100/90 transition-colors text-left cursor-pointer"
                                                        >
                                                            <img
                                                                src={item.image || "https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=120&q=70"}
                                                                alt={item.title}
                                                                className="w-11 h-11 rounded-xl object-cover shrink-0 bg-slate-200"
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <p className="text-xs font-bold text-slate-900 line-clamp-1">
                                                                    {item.title}
                                                                </p>
                                                                <p className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                                                                    <span>{item.destination}</span>
                                                                    <span>•</span>
                                                                    <span className="font-semibold text-[#0369c5]">
                                                                        ₹{Number(item.price || 0).toLocaleString("en-IN")}
                                                                    </span>
                                                                </p>
                                                            </div>
                                                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })()}
                    </form>
                </div>

                {/* Viator-style Carousel Dots */}
                <div className="relative z-10 pb-4 flex items-center justify-center gap-2">
                    {[0, 1, 2].map((dot) => (
                        <button
                            key={dot}
                            type="button"
                            onClick={() => setHeroSlide(dot)}
                            aria-label={`Hero slide ${dot + 1}`}
                            className={`w-2.5 h-2.5 rounded-full border border-white transition-all cursor-pointer ${
                                heroSlide === dot ? "bg-white scale-110" : "bg-transparent hover:bg-white/50"
                            }`}
                        />
                    ))}
                </div>
            </section>

            {/* 2. VIATOR-STYLE CENTERED "WHY BOOK WITH US?" STRIP */}
            <section className="bg-white border-b border-slate-100">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 text-center space-y-8">
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
                        Why book with GetHotelStays?
                    </h2>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
                        <div className="flex flex-col items-center text-center space-y-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center">
                                <ShieldCheck className="w-6 h-6 text-rose-500" />
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">24/7 customer support</h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 max-w-[200px]">No matter the time zone, we&apos;re here to help.</p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
                                <Compass className="w-6 h-6 text-emerald-600" />
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">Earn &amp; save more</h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 max-w-[200px]">Best-price India tours with instant confirmation.</p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center">
                                <Star className="w-6 h-6 text-amber-500 fill-amber-400" />
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">Millions of reviews</h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 max-w-[200px]">Plan and book with confidence from real travelers.</p>
                        </div>
                        <div className="flex flex-col items-center text-center space-y-2.5">
                            <div className="w-12 h-12 rounded-2xl bg-sky-50 flex items-center justify-center">
                                <CheckCircle2 className="w-6 h-6 text-[#0369c5]" />
                            </div>
                            <h3 className="text-xs sm:text-sm font-bold text-slate-900">Plan your way</h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 max-w-[200px]">Stay flexible with free cancellation &amp; pay later.</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Widescreen Desktop Container */}
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-7 sm:pt-9 space-y-8 sm:space-y-10">

                {/* 3. TOP DESTINATIONS IN INDIA — ALL DESTINATIONS WITH PHOTOS */}
                <section className="space-y-4">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
                            Top destinations in India
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                            Explore {allDestinations.length > 0 ? allDestinations.length : destinationStories.length} destinations across India
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                        {(allDestinations.length > 0
                            ? allDestinations
                            : destinationStories.map(s => ({ name: s.name, tourCount: 0, image: s.storyImage || s.image }))
                        ).map((destItem) => (
                            <Link
                                key={destItem.name}
                                to={`/${langCode}/packages/${createPackageSlug(destItem.name)}-tours/`}
                                className="group relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-lg transition-all bg-slate-100 block"
                            >
                                <img
                                    src={destItem.image}
                                    alt={`${destItem.name} Tours and Sightseeing Packages`}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                    loading="lazy"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                                <div className="absolute bottom-2.5 left-3 right-3 text-left">
                                    <h3 className="text-sm sm:text-base font-extrabold text-white leading-tight drop-shadow">
                                        {destItem.name}
                                    </h3>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>

                {/* AEO & GEO Answerable FAQ Section for Google AI Overviews, ChatGPT & Perplexity */}
                <section className="pt-2 space-y-4">
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-950 tracking-tight">
                        India Tours &amp; Sightseeing — Frequently Asked Questions
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {[
                            {
                                q: "How many India tour packages are available on GetHotelStays?",
                                a: `GetHotelStays offers ${catalogTotal.toLocaleString("en-IN")}+ verified day tours, monument skip-the-line passes, heritage walks, and multi-day excursions across 131+ Indian destinations including Delhi, Agra, Jaipur, Goa, Kerala, Udaipur, Varanasi, and Ladakh.`
                            },
                            {
                                q: "Do India tours include free cancellation and instant confirmation?",
                                a: "Yes. Most guided tours and day trips on GetHotelStays feature instant confirmation and free cancellation up to 24 hours before departure."
                            },
                            {
                                q: "What are the most popular tour circuits in India?",
                                a: "The Golden Triangle (Delhi, Agra Taj Mahal & Jaipur), Kerala Backwaters & Munnar, Goa Beaches & Cruises, Varanasi Ganga Aarti, Udaipur Palaces, and Ladakh Himalayan expeditions are top-booked experiences."
                            },
                            {
                                q: "Can I pair a day tour with an hourly or overnight hotel room?",
                                a: "Yes. You can book verified 3-hour, 6-hour, 12-hour, or full-day hotel stays across India directly on GetHotelStays alongside your tour."
                            }
                        ].map((faq) => (
                            <details key={faq.q} className="group rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 open:bg-white open:shadow-xs transition-all">
                                <summary className="text-xs sm:text-sm font-bold text-slate-900 cursor-pointer list-none flex items-center justify-between gap-2">
                                    <span>{faq.q}</span>
                                    <ChevronDown className="w-4 h-4 text-slate-400 group-open:rotate-180 transition-transform shrink-0" />
                                </summary>
                                <p className="text-xs text-slate-600 leading-relaxed mt-2">{faq.a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                {/* 4. WHITISH LIQUID GLASSMORPHISM FREE CANCELLATION BANNER */}
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white/90 via-slate-50/80 to-white/65 backdrop-blur-md backdrop-saturate-200 border border-slate-200/90 shadow-[inset_0_2px_2px_rgba(255,255,255,1),inset_0_-3px_10px_rgba(148,163,184,0.16),0_18px_45px_rgba(15,23,42,0.08)] text-slate-900 p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
                    <span className="pointer-events-none absolute inset-x-10 top-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-white to-transparent" />
                    <div className="relative z-10 space-y-2 text-center md:text-left">
                        <span className="inline-block px-3 py-1 rounded-full bg-slate-900/[0.06] border border-slate-200/80 text-slate-700 text-[11px] font-bold uppercase tracking-wider">
                            Flexible Travel Promise
                        </span>
                        <h3 className="text-xl sm:text-2xl font-black tracking-tight text-slate-950">
                            Keep planning with Free Cancellation
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                            Plans change — cancel most India day trips and guided tours up to 24 hours in advance for a full refund, or pair your tour with an hourly or full-day stay.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate(`/${langCode}/hotels`)}
                        className="relative z-10 liquid-pill px-6 py-3 rounded-full bg-gradient-to-b from-white via-slate-50 to-slate-100 border border-slate-300/80 text-slate-900 hover:border-[#0369c5] hover:text-[#0369c5] text-xs sm:text-sm font-extrabold shadow-[inset_0_1.5px_0_#ffffff,0_6px_18px_rgba(15,23,42,0.08)] transition-all cursor-pointer shrink-0 active:scale-95"
                    >
                        Explore Verified Hotels →
                    </button>
                </section>
            </div>
            </>
            )}

            {/* DEDICATED SEARCH RESULTS PAGE VIEW */}
            {isSearchResultsView && (
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6">
                <div className="space-y-4 sm:space-y-5" ref={packagesGridRef}>
                    {/* Compact Search Results Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                        <div className="space-y-1">
                            <button
                                type="button"
                                onClick={() => navigate(`/${langCode}/packages`)}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0369c5] hover:underline cursor-pointer"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                <span>Back to Tours Home</span>
                            </button>
                            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
                                {urlQuery
                                    ? `Tours matching "${urlQuery}"`
                                    : selectedDestination !== "All"
                                    ? `${selectedDestination} Tours & Experiences`
                                    : "All India Tours & Experiences"}
                            </h1>
                        </div>
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                goToSearchPage({ q: searchQuery.trim() || undefined, destination: selectedDestination !== "All" ? selectedDestination : undefined, date: travelDate || undefined });
                            }}
                            className="flex items-center gap-2 bg-slate-100 rounded-full px-3.5 py-2 border border-slate-200 w-full sm:w-80"
                        >
                            <Search className="w-4 h-4 text-slate-400 shrink-0" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Refine search..."
                                className="w-full text-xs sm:text-sm text-slate-900 bg-transparent outline-none"
                            />
                            {searchQuery && (
                                <button type="button" onClick={() => setSearchQuery("")} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </form>
                    </div>

                    {/* Quick Filter Pill Buttons (Exact Viator Style) */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                        <button
                            type="button"
                            onClick={() => setIsFilterOpen(prev => !prev)}
                            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                                isFilterOpen
                                    ? "bg-slate-900 text-white border-slate-900"
                                    : "bg-white border-slate-300 text-slate-800 hover:border-slate-400"
                            }`}
                        >
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            <span>Filters</span>
                        </button>

                        {/* Destination Pills */}
                        {[
                            "All", "Delhi", "Agra", "Jaipur", "Goa", "Kerala", "Mumbai",
                            "Kashmir", "Ladakh", "Varanasi", "Himachal", "Udaipur", "Amritsar",
                            "Rishikesh", "South India", "Kolkata", "Andaman"
                        ].map((dest) => {
                            const isSelected = selectedDestination === dest;
                            return (
                                <button
                                    key={dest}
                                    type="button"
                                    onClick={() => {
                                        setSelectedDestination(dest);
                                        setSearchQuery("");
                                    }}
                                    className={`px-4 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                                        isSelected
                                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                            : "bg-white border-slate-300 text-slate-700 hover:border-slate-400 hover:bg-slate-50"
                                    }`}
                                >
                                    {dest === "All" ? "All Tours" : dest}
                                </button>
                            );
                        })}
                    </div>

                    {/* Expandable Badge / Interest Filter Bar */}
                    {isFilterOpen && (
                        <div className="flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">Category:</span>
                            {["All", "Bestseller", "Top Rated", "Trending", "Private Luxury"].map((tag) => (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => setSelectedFilterTag(tag)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                                        selectedFilterTag === tag
                                            ? "bg-[#0369c5] text-white border-[#0369c5]"
                                            : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
                                    }`}
                                >
                                    {tag}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Results Count & Sort By */}
                    <div className="flex items-center justify-between text-xs sm:text-sm text-slate-500 pt-1 pb-1">
                        <span className="font-semibold text-slate-900">
                            {!packagesLoading ? `${(totalCount || filteredPackages.length).toLocaleString("en-IN")} results` : "Loading tours..."}
                        </span>
                        <div className="flex items-center gap-1.5 font-medium text-slate-700">
                            <span>Sort by:</span>
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as any)}
                                className="font-bold text-slate-900 bg-transparent border border-slate-200 rounded-lg px-2 py-1 text-xs cursor-pointer outline-none focus:border-[#0369c5]"
                            >
                                <option value="featured">Featured</option>
                                <option value="rating">Top Rated</option>
                                <option value="price_asc">Price: Low to High</option>
                                <option value="price_desc">Price: High to Low</option>
                            </select>
                        </div>
                    </div>

                    {packagesLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
                            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                                <div key={i} className="bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-xs animate-pulse">
                                    <div className="aspect-[4/3] bg-slate-200" />
                                    <div className="p-3.5 sm:p-4 space-y-2.5">
                                        <div className="h-4 bg-slate-200 rounded w-full" />
                                        <div className="h-4 bg-slate-200 rounded w-3/4" />
                                        <div className="h-3 bg-slate-100 rounded w-1/2 pt-1" />
                                        <div className="flex justify-between items-end pt-3 border-t border-slate-100">
                                            <div className="h-4 bg-slate-200 rounded w-16" />
                                            <div className="h-5 bg-slate-200 rounded w-20" />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : packages.length === 0 ? (
                        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200/80 space-y-3 shadow-sm">
                            <Sparkles className="w-10 h-10 text-brand-600 mx-auto" />
                            <h3 className="text-lg font-black text-slate-900">Custom Tour Packages Coming Soon</h3>
                            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                                Handcrafted holiday packages with verified stays, transfers and itineraries will be available soon.
                            </p>
                        </div>
                    ) : filteredPackages.length === 0 ? (
                        <div className="bg-white rounded-3xl p-16 text-center border border-slate-200/80 space-y-4 shadow-sm">
                            <Search className="w-10 h-10 text-slate-300 mx-auto" />
                            <h3 className="text-base font-bold text-slate-800">No Tour Packages Found</h3>
                            <p className="text-xs text-slate-500 max-w-md mx-auto">
                                We couldn't find any packages matching "{selectedDestination !== "All" ? selectedDestination : searchQuery}". Try selecting another destination.
                            </p>
                            <button
                                onClick={() => { setSelectedDestination("All"); setSearchQuery(""); setSelectedFilterTag("All"); }}
                                className="px-5 py-2.5 bg-brand-600 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer hover:bg-brand-700 transition-all inline-block"
                            >
                                View All Available Packages
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
                            {sortedPackages.map((pkg) => {
                                const packageSlug = pkg.slug || createPackageSlug(pkg.title);
                                const photosList = Array.isArray(pkg.gallery) && pkg.gallery.length > 0
                                    ? pkg.gallery
                                    : [pkg.image || "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80"];
                                const displayImg = photosList[0];
                                const isWishlisted = Boolean(wishlist[pkg.id]);
                                const isDiscounted = Boolean(pkg.originalPrice && pkg.originalPrice > pkg.price);
                                const badgeText = pkg.badge || (isDiscounted ? "Special Offer" : "Best Seller");
                                const isSpecialOffer = badgeText.toLowerCase().includes("offer") || badgeText.toLowerCase().includes("special");

                                return (
                                    <Link
                                        key={pkg.id}
                                        to={`/${langCode}/packages/${packageSlug}`}
                                        className="group bg-white rounded-2xl overflow-hidden border border-slate-200/90 hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
                                    >
                                        {/* 1. Image Box (Aspect 4:3) */}
                                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                                            <img
                                                src={displayImg}
                                                alt={pkg.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                loading="lazy"
                                            />

                                            {/* Badge on Top-Left (Viator Style Pill) */}
                                            {badgeText && (
                                                <div className="absolute top-2.5 left-2.5 z-10">
                                                    <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full shadow-xs ${
                                                        isSpecialOffer
                                                            ? "bg-rose-100 text-rose-800"
                                                            : "bg-emerald-100 text-emerald-800"
                                                    }`}>
                                                        {badgeText}
                                                    </span>
                                                </div>
                                            )}

                                            {/* Wishlist Heart on Top-Right */}
                                            <button
                                                type="button"
                                                onClick={(e) => toggleWishlist(e, pkg.id)}
                                                className="absolute top-2.5 right-2.5 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors z-10 cursor-pointer"
                                                title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                                            >
                                                <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? "fill-rose-500 text-rose-500" : "text-white"}`} />
                                            </button>

                                            {/* Carousel Indicator Dots */}
                                            <div className="absolute bottom-2.5 left-0 right-0 flex items-center justify-center gap-1 pointer-events-none z-10">
                                                <span className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
                                                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                                                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                                                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                                                <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
                                            </div>
                                        </div>

                                        {/* 2. Card Content Body */}
                                        <div className="p-3.5 sm:p-4 flex flex-col justify-between flex-1 gap-2">
                                            <div className="space-y-1">
                                                {/* Title (2 lines clamp) */}
                                                <h3 className="font-bold text-sm sm:text-[15px] text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors min-h-[40px]">
                                                    {pkg.title}
                                                </h3>

                                                {/* Specs (Duration • Free Cancellation) */}
                                                <p className="text-xs text-slate-500 font-normal">
                                                    {pkg.duration} • Free Cancellation
                                                </p>
                                            </div>

                                            {/* Bottom Row: Rating on Left, Price on Right */}
                                            <div className="flex items-end justify-between pt-2 border-t border-slate-100 mt-auto">
                                                {/* Rating */}
                                                <div className="flex items-center gap-1 text-xs">
                                                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                                                        ★ {pkg.rating ? Number(pkg.rating).toFixed(1) : "4.9"}
                                                    </span>
                                                    <span className="text-slate-400 font-normal">
                                                        ({(pkg.reviewsCount || 120).toLocaleString()})
                                                    </span>
                                                </div>

                                                {/* Price */}
                                                <div className="text-right">
                                                    <span className="text-[10px] sm:text-[11px] text-slate-500 font-normal block leading-tight">
                                                        from
                                                    </span>
                                                    <div className="flex items-baseline justify-end gap-1">
                                                        {isDiscounted && (
                                                            <span className="text-xs text-slate-400 line-through font-normal">
                                                                ₹{pkg.originalPrice?.toLocaleString("en-IN")}
                                                            </span>
                                                        )}
                                                        <span className={`text-sm sm:text-base font-extrabold ${isDiscounted ? "text-rose-600" : "text-slate-950"}`}>
                                                            ₹{pkg.price?.toLocaleString("en-IN")}
                                                        </span>
                                                    </div>
                                                    <span className="text-[9px] text-slate-400 block leading-tight mt-0.5">
                                                        Price varies by group size
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                    {hasMore && !packagesLoading && (
                        <div className="flex justify-center pt-6 pb-2">
                            <button
                                type="button"
                                disabled={loadingMore}
                                onClick={() => loadPackagesPage(currentPage + 1, true)}
                                className="px-6 py-3 rounded-full bg-slate-950 hover:bg-[#0369c5] text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2"
                            >
                                {loadingMore ? "Loading more tours..." : `Load More Tours (${packages.length.toLocaleString("en-IN")} of ${totalCount.toLocaleString("en-IN")})`}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            )}

            {/* 3. FULLSCREEN INSTAGRAM-STYLE STORY VIEWER MODAL */}
            <AnimatePresence>
                {activeStoryIndex !== null && currentStory && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-2xl flex items-center justify-center select-none"
                    >
                        {/* Center Story Container (Aspect Ratio 9:16 Mobile View on all devices) */}
                        <motion.div
                            initial={{ scale: 0.92, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.92, y: 20 }}
                            transition={{ type: "spring", damping: 25, stiffness: 300 }}
                            className="relative w-full max-w-md h-[92vh] max-h-[820px] rounded-3xl overflow-hidden bg-slate-950 shadow-2xl flex flex-col justify-between"
                            onMouseDown={() => setIsStoryPaused(true)}
                            onMouseUp={() => setIsStoryPaused(false)}
                            onTouchStart={() => setIsStoryPaused(true)}
                            onTouchEnd={() => setIsStoryPaused(false)}
                        >
                            {/* Background Story Image */}
                            <img
                                src={currentStory.storyImage || currentStory.image}
                                alt={currentStory.name}
                                className="absolute inset-0 w-full h-full object-cover"
                            />

                            {/* Cinematic Top & Bottom Gradients */}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/80 pointer-events-none" />

                            {/* Top Instagram Progress Bars */}
                            <div className="relative z-30 pt-3 px-3.5 space-y-3">
                                <div className="flex items-center gap-1.5">
                                    {destinationStories.map((_, i) => (
                                        <div key={i} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-white transition-all duration-75 ease-linear"
                                                style={{
                                                    width:
                                                        i < activeStoryIndex
                                                            ? "100%"
                                                            : i === activeStoryIndex
                                                            ? `${storyProgress}%`
                                                            : "0%"
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>

                                {/* Story Header Bar */}
                                <div className="flex items-center justify-between text-white">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-10 h-10 rounded-full p-[2px] bg-gradient-to-tr from-blue-600 via-sky-400 to-indigo-600 shadow-md shadow-sky-500/30">
                                            <img
                                                src={currentStory.image}
                                                alt={currentStory.name}
                                                className="w-full h-full rounded-full object-cover border border-white"
                                            />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-1.5">
                                                <h3 className="font-extrabold text-sm tracking-tight text-white">{currentStory.name}</h3>
                                                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 fill-blue-400" />
                                            </div>
                                            <span className="text-[10px] text-white/75 font-medium">{currentStory.tourCountText}</span>
                                        </div>
                                    </div>

                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveStoryIndex(null);
                                        }}
                                        className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-md hover:bg-white/40 text-white flex items-center justify-center transition-all cursor-pointer"
                                        aria-label="Close Story"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            {/* Left & Right Interactive Tap Zones */}
                            <div className="absolute inset-0 z-20 flex">
                                <div
                                    className="w-1/3 h-full cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePrevStory();
                                    }}
                                />
                                <div
                                    className="w-2/3 h-full cursor-pointer"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleNextStory();
                                    }}
                                />
                            </div>

                            {/* Minimal Bottom Story Content & Action */}
                            <div className="relative z-30 p-4 sm:p-6 space-y-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                                <div>
                                    <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight drop-shadow-md">
                                        {currentStory.name}
                                    </h2>
                                    <p className="text-xs sm:text-sm text-white/80 font-medium drop-shadow-sm mt-0.5">
                                        {currentStory.tagline}
                                    </p>
                                </div>

                                {/* Minimal Direct Explore Button */}
                                <div className="pt-1">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleExploreFromStory(currentStory);
                                        }}
                                        className="w-full py-3 px-5 bg-white/20 hover:bg-white text-white hover:text-slate-950 backdrop-blur-xl border border-white/40 font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                                    >
                                        <span>Explore {currentStory.name} Tours</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </motion.div>

                        {/* Outside Desktop Navigation Chevrons */}
                        {activeStoryIndex > 0 && (
                            <button
                                onClick={handlePrevStory}
                                className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center backdrop-blur-xl border border-white/20 transition-all cursor-pointer"
                                aria-label="Previous Destination"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </button>
                        )}

                        {activeStoryIndex < destinationStories.length - 1 && (
                            <button
                                onClick={handleNextStory}
                                className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white items-center justify-center backdrop-blur-xl border border-white/20 transition-all cursor-pointer"
                                aria-label="Next Destination"
                            >
                                <ChevronRight className="w-6 h-6" />
                            </button>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
