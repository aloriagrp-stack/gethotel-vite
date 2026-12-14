'use client';
import { useState, useEffect } from "react";
import { 
    Sparkles, RefreshCw, CheckCircle2, AlertCircle, 
    Star, Globe, Link2, ChevronDown, Hotel
} from "lucide-react";
import { cn } from "@/lib/utils";
import { adminApi } from "@/lib/api";

interface AdminReviewImporterProps {
    hotels: any[];
    loadingHotels?: boolean;
    hotelId?: number | "";
    onHotelIdChange?: (id: number | "") => void;
    onImportSuccess?: () => void;
}

export default function AdminReviewImporter({
    hotels,
    loadingHotels = false,
    hotelId: propHotelId,
    onHotelIdChange,
    onImportSuccess
}: AdminReviewImporterProps) {
    const [localHotelId, setLocalHotelId] = useState<number | "">("");
    const [reviewsUrl, setReviewsUrl] = useState("");
    const [rawText, setRawText] = useState("");
    const [importingReviews, setImportingReviews] = useState(false);
    const [importStatusSteps, setImportStatusSteps] = useState<string[]>([]);
    const [activeImportStepIndex, setActiveImportStepIndex] = useState(0);
    const [importedReviews, setImportedReviews] = useState<any[]>([]);
    const [reviewsError, setReviewsError] = useState("");
    const [importSuccessMsg, setImportSuccessMsg] = useState("");

    // Determine selected hotel ID based on prop or local state
    const isControlled = propHotelId !== undefined;
    const selectedHotelId = isControlled ? propHotelId : localHotelId;

    const activeHotel = hotels.find(h => h.id === selectedHotelId);

    const handleHotelChange = (id: number | "") => {
        if (!isControlled) {
            setLocalHotelId(id);
        }
        if (onHotelIdChange) {
            onHotelIdChange(id);
        }
    };

    const handleImportReviews = async () => {
        if (!selectedHotelId) {
            alert("Please select a target hotel first.");
            return;
        }
        if ((!reviewsUrl.trim() || !reviewsUrl.startsWith("http")) && !rawText.trim()) {
            alert("Please enter a valid HTTP/HTTPS URL or paste review text.");
            return;
        }
        setImportingReviews(true);
        setReviewsError("");
        setImportSuccessMsg("");
        setImportedReviews([]);
        
        const steps = [
            "Connecting to review source...",
            "Fetching & cleaning listing content...",
            "Extracting guest reviews & ratings...",
            "Creating reviewer records in database...",
            "Storing reviews and recalculating hotel rating..."
        ];
        
        setActiveImportStepIndex(0);
        setImportStatusSteps([`⏳ ${steps[0]}`]);
        
        const stepInterval = setInterval(() => {
            setActiveImportStepIndex(prev => {
                const next = prev + 1;
                if (next < steps.length) {
                    setImportStatusSteps(current => [...current.slice(0, -1), `✓ ${steps[prev]}`, `⏳ ${steps[next]}`]);
                    return next;
                } else {
                    clearInterval(stepInterval);
                    return prev;
                }
            });
        }, 2000);

        try {
            const res = await adminApi.importReviews({
                hotelId: Number(selectedHotelId),
                url: reviewsUrl.trim() || "",
                rawText: rawText.trim() || undefined
            });
            
            clearInterval(stepInterval);
            setImportStatusSteps(steps.map(s => `✓ ${s}`));
            
            if (res.success) {
                setImportSuccessMsg(res.message || "Reviews imported successfully!");
                setImportedReviews(res.data || []);
                setReviewsUrl("");
                setRawText("");
                if (onImportSuccess) {
                    onImportSuccess();
                }
            } else {
                setReviewsError(res.message || "Failed to import reviews.");
            }
        } catch (err: any) {
            clearInterval(stepInterval);
            setReviewsError(err.message || "Something went wrong while importing reviews.");
        } finally {
            setImportingReviews(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 max-w-7xl mx-auto items-start text-slate-900 font-sans">
            {/* Left Side: Form & Logs */}
            <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-xl shadow-xs p-5 sm:p-6 space-y-5">
                <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase text-slate-800 tracking-wider flex items-center gap-2">
                        <Globe className="w-4 h-4 text-emerald-600" />
                        <span>Import OTA Reviews</span>
                    </h4>
                    <p className="text-[11px] text-slate-500 leading-normal">
                        Import verified reviews from a Booking.com / TripAdvisor URL or pasted review text.
                    </p>
                </div>

                <div className="space-y-4">
                    {/* Hotel Selector */}
                    {!isControlled && (
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold uppercase text-slate-500 tracking-wider block">Target Property</label>
                            <div className="relative">
                                <select
                                    value={selectedHotelId}
                                    onChange={(e) => handleHotelChange(e.target.value === "" ? "" : Number(e.target.value))}
                                    disabled={importingReviews || loadingHotels}
                                    className="appearance-none w-full pl-3.5 pr-10 py-2.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-900 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-2xs"
                                >
                                    {loadingHotels ? (
                                        <option value="">Loading properties list...</option>
                                    ) : (
                                        <>
                                            <option value="">-- Select Property --</option>
                                            {hotels.map((h) => (
                                                <option key={h.id} value={h.id}>
                                                    {h.name} ({h.city})
                                                </option>
                                            ))}
                                        </>
                                    )}
                                </select>
                                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold uppercase text-slate-500 tracking-wider block">OTA Hotel URL</label>
                        <div className="relative">
                            <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="url"
                                placeholder="https://www.booking.com/hotel/in/hotel-slug.html"
                                value={reviewsUrl}
                                onChange={(e) => setReviewsUrl(e.target.value)}
                                disabled={importingReviews || !selectedHotelId}
                                className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:border-slate-900 outline-none transition-all placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed shadow-2xs"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] font-semibold uppercase text-slate-500 tracking-wider block">
                            Or Paste Review Text <span className="normal-case font-normal text-slate-400">(optional)</span>
                        </label>
                        <textarea
                            rows={3}
                            placeholder="Paste copied guest reviews here if the site blocks automated fetching..."
                            value={rawText}
                            onChange={(e) => setRawText(e.target.value)}
                            disabled={importingReviews || !selectedHotelId}
                            className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:border-slate-900 outline-none transition-all placeholder:text-slate-400 disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed shadow-2xs resize-y"
                        />
                        {!selectedHotelId && (
                            <p className="text-[11px] font-medium text-amber-600 flex items-center gap-1 pt-0.5">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" /> Select a target hotel above to enable importing.
                            </p>
                        )}
                    </div>

                    <button
                        onClick={handleImportReviews}
                        disabled={importingReviews || !selectedHotelId || (!reviewsUrl.trim() && !rawText.trim())}
                        className="w-full py-2.5 bg-slate-900 text-white rounded-lg font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
                    >
                        {importingReviews ? (
                            <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Fetching Reviews...</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Fetch & Import Reviews</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Status Steps Tracker */}
                {importStatusSteps.length > 0 && (
                    <div className="border-t border-slate-200 pt-4 space-y-2">
                        <span className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider">Sync Log / Status:</span>
                        <div className="bg-slate-50 border border-slate-200 text-slate-700 p-3.5 rounded-lg font-mono text-[11px] leading-relaxed space-y-1">
                            {importStatusSteps.map((stepMsg, idx) => (
                                <div key={idx} className={cn(
                                    "transition-opacity duration-300",
                                    stepMsg.includes("⏳") ? "text-amber-600 font-semibold" : "text-emerald-700"
                                )}>
                                    {stepMsg}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Message Banners */}
                {reviewsError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg leading-normal flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                        <span>{reviewsError}</span>
                    </div>
                )}

                {importSuccessMsg && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium rounded-lg leading-normal flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                        <span>{importSuccessMsg}</span>
                    </div>
                )}
            </div>

            {/* Right Side: Imported Preview Grid */}
            <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-xl shadow-xs p-5 sm:p-6 min-h-[400px]">
                <div className="pb-4 border-b border-slate-100 mb-5 flex justify-between items-center">
                    <div>
                        <h4 className="text-xs font-bold uppercase text-slate-800 tracking-wider">
                            Imported Reviews Preview ({importedReviews.length})
                        </h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                            Freshly imported database records
                        </p>
                    </div>
                    {selectedHotelId && activeHotel && (
                        <div className="text-right">
                            <div className="text-xs font-bold text-slate-900">
                                ⭐ {activeHotel.guestRating || "N/A"}
                            </div>
                            <div className="text-[10px] font-medium text-slate-500">
                                {activeHotel.reviewCount || 0} Total Reviews
                            </div>
                        </div>
                    )}
                </div>

                {importedReviews.length > 0 ? (
                    <div className="space-y-3.5">
                        {importedReviews.map((rev, rIdx) => (
                            <div key={rIdx} className="p-4 border border-slate-200 bg-slate-50/50 rounded-xl space-y-2.5">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center uppercase">
                                            {rev.user?.name ? rev.user.name.slice(0, 2) : (rev.userName ? rev.userName.slice(0, 2) : "G")}
                                        </div>
                                        <div>
                                            <h5 className="text-xs font-semibold text-slate-900">{rev.user?.name || rev.userName || "Verified Guest"}</h5>
                                            <span className="text-[10px] text-slate-400 font-medium">
                                                {rev.createdAt ? new Date(rev.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-0.5">
                                        {Array.from({ length: rev.rating || 5 }).map((_, starIdx) => (
                                            <Star key={starIdx} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                        ))}
                                    </div>
                                </div>

                                <p className="text-xs text-slate-600 leading-relaxed italic">
                                    "{rev.comment}"
                                </p>

                                {/* Subscores Grid */}
                                <div className="grid grid-cols-5 gap-2 pt-2 border-t border-slate-200/80 text-center">
                                    <div className="bg-white border border-slate-200 p-1.5 rounded-lg">
                                        <div className="text-[11px] font-bold text-slate-900">{rev.cleanliness || 5}/5</div>
                                        <div className="text-[9px] font-medium text-slate-400 uppercase mt-0.5">Clean</div>
                                    </div>
                                    <div className="bg-white border border-slate-200 p-1.5 rounded-lg">
                                        <div className="text-[11px] font-bold text-slate-900">{rev.comfort || 5}/5</div>
                                        <div className="text-[9px] font-medium text-slate-400 uppercase mt-0.5">Comfort</div>
                                    </div>
                                    <div className="bg-white border border-slate-200 p-1.5 rounded-lg">
                                        <div className="text-[11px] font-bold text-slate-900">{rev.location || 5}/5</div>
                                        <div className="text-[9px] font-medium text-slate-400 uppercase mt-0.5">Loc</div>
                                    </div>
                                    <div className="bg-white border border-slate-200 p-1.5 rounded-lg">
                                        <div className="text-[11px] font-bold text-slate-900">{rev.staff || 5}/5</div>
                                        <div className="text-[9px] font-medium text-slate-400 uppercase mt-0.5">Staff</div>
                                    </div>
                                    <div className="bg-white border border-slate-200 p-1.5 rounded-lg">
                                        <div className="text-[11px] font-bold text-slate-900">{rev.valueForMoney || 5}/5</div>
                                        <div className="text-[9px] font-medium text-slate-400 uppercase mt-0.5">Value</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="h-[300px] flex flex-col items-center justify-center text-center p-6 space-y-3">
                        <div className="w-12 h-12 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center">
                            <Hotel className="w-5 h-5 text-slate-400" />
                        </div>
                        <div className="space-y-1">
                            <h5 className="text-xs font-bold uppercase text-slate-700 tracking-wider">No reviews fetched yet</h5>
                            <p className="text-xs text-slate-400 leading-normal max-w-sm">
                                Select a hotel, paste an OTA hotel URL or review text on the left panel, and click Fetch &amp; Import Reviews.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
