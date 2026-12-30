import React, { createContext, useContext, useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

export interface Currency {
    name: string;
    code: string;
    symbol: string;
    flag: string;
}

export interface Language {
    name: string;
    native: string;
    flag: string;
    code: string;
}

export const currencies: Currency[] = [
    { name: "Indian Rupee", code: "INR", symbol: "₹", flag: "🇮🇳" },
    { name: "US Dollar", code: "USD", symbol: "$", flag: "🇺🇸" },
    { name: "Euro", code: "EUR", symbol: "€", flag: "🇪🇺" },
    { name: "British Pound", code: "GBP", symbol: "£", flag: "🇬🇧" },
    { name: "UAE Dirham", code: "AED", symbol: "د.إ", flag: "🇦🇪" },
    { name: "Saudi Riyal", code: "SAR", symbol: "﷼", flag: "🇸🇦" },
    { name: "Qatari Riyal", code: "QAR", symbol: "﷼", flag: "🇶🇦" },
    { name: "Kuwaiti Dinar", code: "KWD", symbol: "د.ك", flag: "🇰🇼" },
    { name: "Omani Rial", code: "OMR", symbol: "﷼", flag: "🇴🇲" },
    { name: "Bahraini Dinar", code: "BHD", symbol: ".د.ب", flag: "🇧🇭" },
    { name: "Australian Dollar", code: "AUD", symbol: "A$", flag: "🇦🇺" },
    { name: "Canadian Dollar", code: "CAD", symbol: "C$", flag: "🇨🇦" },
    { name: "Singapore Dollar", code: "SGD", symbol: "S$", flag: "🇸🇬" },
    { name: "New Zealand Dollar", code: "NZD", symbol: "NZ$", flag: "🇳🇿" },
    { name: "Swiss Franc", code: "CHF", symbol: "CHF", flag: "🇨🇭" },
    { name: "Japanese Yen", code: "JPY", symbol: "¥", flag: "🇯🇵" },
    { name: "Chinese Yuan", code: "CNY", symbol: "¥", flag: "🇨🇳" },
    { name: "Hong Kong Dollar", code: "HKD", symbol: "HK$", flag: "🇭🇰" },
    { name: "South Korean Won", code: "KRW", symbol: "₩", flag: "🇰🇷" },
    { name: "Thai Baht", code: "THB", symbol: "฿", flag: "🇹🇭" },
    { name: "Malaysian Ringgit", code: "MYR", symbol: "RM", flag: "🇲🇾" },
    { name: "Indonesian Rupiah", code: "IDR", symbol: "Rp", flag: "🇮🇩" },
    { name: "Russian Ruble", code: "RUB", symbol: "₽", flag: "🇷🇺" },
    { name: "South African Rand", code: "ZAR", symbol: "R", flag: "🇿🇦" },
    { name: "Brazilian Real", code: "BRL", symbol: "R$", flag: "🇧🇷" },
    { name: "Turkish Lira", code: "TRY", symbol: "₺", flag: "🇹🇷" },
    { name: "Nepalese Rupee", code: "NPR", symbol: "₨", flag: "🇳🇵" },
    { name: "Sri Lankan Rupee", code: "LKR", symbol: "Rs", flag: "🇱🇰" },
    { name: "Bangladeshi Taka", code: "BDT", symbol: "৳", flag: "🇧🇩" }
];

export const languages: Language[] = [
    { name: "English", native: "English", flag: "🇺🇸", code: "en" },
    { name: "Hindi", native: "हिन्दी", flag: "🇮🇳", code: "hi" },
    { name: "Spanish", native: "Español", flag: "🇪🇸", code: "es" },
    { name: "French", native: "Français", flag: "🇫🇷", code: "fr" },
    { name: "Italian", native: "Italiano", flag: "🇮🇹", code: "it" },
    { name: "German", native: "Deutsch", flag: "🇩🇪", code: "de" },
    { name: "Chinese", native: "中文", flag: "🇨🇳", code: "zh" },
    { name: "Japanese", native: "日本語", flag: "🇯🇵", code: "ja" },
    { name: "Arabic", native: "العربية", flag: "🇸🇦", code: "ar" },
    { name: "Russian", native: "Русский", flag: "🇷🇺", code: "ru" },
    { name: "Portuguese", native: "Português", flag: "🇵🇹", code: "pt" }
];

interface LocaleContextType {
    langCode: string;
    currency: Currency;
    exchangeRate: number;
    changeLanguage: (code: string, shouldNavigate?: boolean) => void;
    changeCurrency: (curr: Currency) => Promise<void>;
    detectAndInitLocale: () => Promise<void>;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

// Fallback rates if API fails (aligned with live market rates per 1 INR)
const fallbacks: Record<string, number> = {
    INR: 1,
    USD: 0.0117,
    EUR: 0.0108,
    GBP: 0.0092,
    AED: 0.043,
    SAR: 0.044,
    QAR: 0.0426,
    KWD: 0.0036,
    OMR: 0.0045,
    BHD: 0.0044,
    AUD: 0.0185,
    CAD: 0.0165,
    SGD: 0.0158,
    NZD: 0.0205,
    CHF: 0.0104,
    JPY: 1.82,
    CNY: 0.085,
    HKD: 0.091,
    KRW: 16.8,
    THB: 0.40,
    MYR: 0.052,
    IDR: 188,
    RUB: 1.15,
    ZAR: 0.21,
    BRL: 0.071,
    TRY: 0.41,
    NPR: 1.60,
    LKR: 3.45,
    BDT: 1.40
};

export const LocaleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();

    // 1. Language & Currency deterministic SSR-safe initialization (hydrated on mount)
    const [langCode, setLangCodeState] = useState<string>("en");
    const [currency, setCurrencyState] = useState<Currency>({ name: "Indian Rupee", code: "INR", symbol: "₹", flag: "🇮🇳" });
    const [exchangeRate, setExchangeRate] = useState<number>(1);
    const [isHydrated, setIsHydrated] = useState<boolean>(false);

    useEffect(() => {
        const pathSegments = window.location.pathname.split("/").filter(Boolean);
        const urlLang = pathSegments[0]?.toLowerCase();
        const savedLang = localStorage.getItem("user-language");
        const isManualLang = localStorage.getItem("user-language-manual");
        const navBase = (navigator.language || (navigator.languages && navigator.languages[0]) || "en").toLowerCase().split("-")[0];
        const isSupportedNav = languages.some(l => l.code === navBase);

        let initialLang = "en";
        if (urlLang && urlLang !== "en" && languages.some(l => l.code === urlLang)) {
            initialLang = urlLang;
        } else if (savedLang && languages.some(l => l.code === savedLang)) {
            initialLang = savedLang;
        } else if (!isManualLang && isSupportedNav && navBase !== "en") {
            initialLang = navBase;
        }
        setLangCodeState(initialLang);

        const savedCode = localStorage.getItem("user-currency");
        const foundCurr = currencies.find(c => c.code === savedCode);
        if (foundCurr) {
            setCurrencyState(foundCurr);
            const savedRate = localStorage.getItem("currency-rate");
            const parsedRate = savedRate ? parseFloat(savedRate) : 0;
            setExchangeRate(parsedRate > 0 && !(foundCurr.code !== "INR" && parsedRate === 1) ? parsedRate : (fallbacks[foundCurr.code] || 1));
        }
        setIsHydrated(true);
    }, []);

    // Sync state to local storage on changes after hydration
    useEffect(() => {
        if (!isHydrated) return;
        localStorage.setItem("user-language", langCode);
        localStorage.setItem("user-currency", currency.code);
        localStorage.setItem("currency-rate", String(exchangeRate));
    }, [isHydrated, langCode, currency, exchangeRate]);

    // Auto-sync currency based on active langCode if they don't match
    useEffect(() => {
        // If the user has a manually selected currency, do NOT auto-sync it on language changes
        if (typeof window !== "undefined" && localStorage.getItem("user-currency-manual")) {
            return;
        }

        let targetCurrCode = currency.code;
        if (langCode === "es") targetCurrCode = "EUR";
        else if (langCode === "hi") targetCurrCode = "INR";
        else if (["de", "fr", "it"].includes(langCode)) targetCurrCode = "EUR";
        else if (langCode === "ja") targetCurrCode = "JPY";
        else if (langCode === "ar") targetCurrCode = "AED";
        else if (langCode === "ru") targetCurrCode = "RUB";
        else if (langCode === "en") {
            const detectedCurr = typeof window !== "undefined" ? (localStorage.getItem("detected-local-currency") || "INR") : "INR";
            targetCurrCode = detectedCurr;
        }

        if (currency.code !== targetCurrCode) {
            const foundCurr = currencies.find(c => c.code === targetCurrCode);
            if (foundCurr) {
                const immediateRate = fallbacks[foundCurr.code] || 1;
                setCurrencyState(foundCurr);
                setExchangeRate(immediateRate);
                localStorage.setItem("user-currency", foundCurr.code);
                localStorage.setItem("currency-rate", String(immediateRate));
                fetchExchangeRate(foundCurr.code);
            }
        }
    }, [langCode]);

    // Fetch live currency rates
    const fetchExchangeRate = async (targetCode: string): Promise<number> => {
        try {
            const res = await fetch("https://open.er-api.com/v6/latest/INR");
            const data = await res.json();
            if (data && data.rates) {
                const rate = data.rates[targetCode];
                if (rate) {
                    setExchangeRate(rate);
                    localStorage.setItem("currency-rate", String(rate));
                    return rate;
                }
            }
        } catch (e) {
            console.error("Error fetching exchange rates, using fallback:", e);
        }
        const fallbackRate = fallbacks[targetCode] || 1;
        setExchangeRate(fallbackRate);
        localStorage.setItem("currency-rate", String(fallbackRate));
        return fallbackRate;
    };

    // Trigger initial currency rates sync + auto-detect visitor country/currency on first visit
    useEffect(() => {
        if (typeof window !== "undefined" && !localStorage.getItem("user-currency-manual") && !localStorage.getItem("detected-local-currency")) {
            detectAndInitLocale();
        } else {
            fetchExchangeRate(currency.code);
        }
    }, []);

    // Helper to change language and redirect URL
    const changeLanguage = (code: string, shouldNavigate = true) => {
        if (!languages.some(l => l.code === code)) return;
        setLangCodeState(code);
        localStorage.setItem("user-language", code);

        if (shouldNavigate) {
            localStorage.setItem("user-language-manual", "true");
        }

        // Dispatch events for legacy sync in the app
        window.dispatchEvent(new Event("languageChanged"));

        if (shouldNavigate) {
            const pathname = location.pathname;
            const segments = pathname.split("/").filter(Boolean);
            const firstSegment = segments[0];
            const isLangSegment = languages.some(l => l.code === firstSegment);

            if (isLangSegment) {
                segments[0] = code;
            } else {
                segments.unshift(code);
            }

            const newPath = "/" + segments.join("/") + location.search + location.hash;
            navigate(newPath, { replace: true });
        }
    };

    // Helper to change currency
    const changeCurrency = async (curr: Currency) => {
        const immediateRate = fallbacks[curr.code] || 1;
        setCurrencyState(curr);
        setExchangeRate(immediateRate);
        localStorage.setItem("user-currency", curr.code);
        localStorage.setItem("currency-rate", String(immediateRate));
        localStorage.setItem("user-currency-manual", "true"); // Mark as manual preference
        await fetchExchangeRate(curr.code);
        window.dispatchEvent(new Event("currencyChanged"));
    };

    // Detect User Location (Country) and initialize language & currency accordingly
    const detectAndInitLocale = async () => {
        try {
            let country = "";
            // Check browser timezone first (most reliable, networkless, bypasses dynamic IP location errors)
            if (typeof window !== "undefined") {
                try {
                    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") {
                        country = "IN";
                    } else if (tz.startsWith("Europe/")) {
                        if (tz === "Europe/London") {
                            country = "GB";
                        } else if (tz === "Europe/Moscow") {
                            country = "RU";
                        } else {
                            country = "DE"; // Default Europe to Germany for EUR
                        }
                    } else if (tz.startsWith("America/")) {
                        country = "US";
                    } else if (tz === "Asia/Tokyo") {
                        country = "JP";
                    } else if (tz === "Asia/Dubai") {
                        country = "AE";
                    }
                } catch (tzError) {
                    console.warn("Timezone detection failed:", tzError);
                }
            }

            // Fallback to IP geolocation APIs if timezone detection didn't match or failed
            if (!country) {
                // Try freeipapi.com first (reliable, fast, no Cloudflare blocks for dev/local)
                try {
                    const res = await fetch("https://freeipapi.com/api/json");
                    const data = await res.json();
                    if (data && data.countryCode) {
                        country = data.countryCode.toUpperCase();
                    }
                } catch (err) {
                    console.warn("freeipapi.com failed, trying ipapi.co:", err);
                }

                // Fallback to ipapi.co if freeipapi failed
                if (!country) {
                    try {
                        const res = await fetch("https://ipapi.co/json/");
                        const data = await res.json();
                        if (data && data.country_code) {
                            country = data.country_code.toUpperCase();
                        }
                    } catch (err) {
                        console.warn("ipapi.co fallback failed:", err);
                    }
                }
            }

            // Default to India if geolocation failed completely (saves local dev and ad-blocked users)
            if (!country) {
                country = "IN";
            }

            if (country) {
                let targetLang = "en";
                let targetCurr = currencies.find(c => c.code === "INR")!; // Default fallback to INR (Indian Rupee)

                // Map country codes to locales
                if (["ES", "MX", "AR", "CO", "PE", "CL"].includes(country)) {
                    targetLang = "es";
                    targetCurr = currencies.find(c => c.code === (country === "ES" ? "EUR" : "USD")) || targetCurr;
                } else if (country === "IN") {
                    targetLang = "en";
                    targetCurr = currencies.find(c => c.code === "INR")!;
                } else if (["DE", "FR", "IT", "NL", "BE"].includes(country)) {
                    targetLang = country === "DE" ? "de" : (country === "FR" ? "fr" : "en");
                    targetCurr = currencies.find(c => c.code === "EUR")!;
                } else if (country === "GB") {
                    targetLang = "en";
                    targetCurr = currencies.find(c => c.code === "GBP")!;
                } else if (country === "JP") {
                    targetLang = "ja";
                    targetCurr = currencies.find(c => c.code === "JPY")!;
                } else if (country === "AE") {
                    targetLang = "ar";
                    targetCurr = currencies.find(c => c.code === "AED")!;
                } else if (country === "RU") {
                    targetLang = "ru";
                    targetCurr = currencies.find(c => c.code === "RUB")!;
                } else if (["US", "CA", "AU", "SG", "NZ", "HK"].includes(country)) {
                    targetLang = "en";
                    targetCurr = currencies.find(c => c.code === "USD")!;
                }

                // Store detected local currency for language fallback sync
                localStorage.setItem("detected-local-currency", targetCurr.code);

                // If user doesn't have a manual currency preference, sync active currency state to detected local currency
                if (!localStorage.getItem("user-currency-manual")) {
                    const immediateRate = fallbacks[targetCurr.code] || 1;
                    setCurrencyState(targetCurr);
                    setExchangeRate(immediateRate);
                    localStorage.setItem("user-currency", targetCurr.code);
                    localStorage.setItem("currency-rate", String(immediateRate));
                    await fetchExchangeRate(targetCurr.code);
                    window.dispatchEvent(new Event("currencyChanged"));
                }

                // Do not overwrite user selections if they have already manually set language preferences
                if (localStorage.getItem("user-language-manual") || localStorage.getItem("user-language")) {
                    return;
                }

                setLangCodeState(targetLang);
                
                // Redirect user to their detected language prefix
                changeLanguage(targetLang, true);
            }
        } catch (e) {
            console.error("Could not automatically detect location:", e);
        }
    };

    // Auto-detect location on first load
    useEffect(() => {
        detectAndInitLocale();
    }, []);

    // Ensure root homepage visit displays language prefix (/en, /hi, etc.) in the URL
    useEffect(() => {
        if (typeof window !== "undefined") {
            const currentPath = window.location.pathname;
            if (currentPath === "/" || currentPath === "") {
                const target = `/${langCode || "en"}`;
                window.history.replaceState(null, "", target + window.location.search + window.location.hash);
            }
        }
    }, [langCode]);

    return (
        <LocaleContext.Provider value={{ langCode, currency, exchangeRate, changeLanguage, changeCurrency, detectAndInitLocale }}>
            {children}
        </LocaleContext.Provider>
    );
};

export const useLocale = () => {
    const context = useContext(LocaleContext);
    if (!context) {
        throw new Error("useLocale must be used within a LocaleProvider");
    }
    return context;
};
