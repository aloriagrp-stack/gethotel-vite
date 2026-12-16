export interface BookingBreakdown {
    roomCount: number;
    variantIdx: number;
    nights: number;
    durationHours: number;
    isHourly: boolean;
    timeWindow: string | null;
    mealPlan: string;
    specialRequests?: string;
    internalNotes?: string;
    couponCode: string | null;
    discountAmount: number;
    totalPrice: number;
    netTaxable: number;
    gstTax: number;
    grossBase: number;
    rateUnit: number;
    amountPaid: number;
    amountDueAtHotel: number;
    paymentMode: 'PAY_AT_HOTEL' | 'FULL_ONLINE' | 'PARTIAL';
    commissionRate: number;
    commissionAmount: number;
    partnerNetPayout: number;
}

export function parseBookingBreakdown(booking: any): BookingBreakdown {
    if (!booking) {
        return {
            roomCount: 1,
            variantIdx: 0,
            nights: 1,
            durationHours: 24,
            isHourly: false,
            timeWindow: null,
            mealPlan: 'Room Only',
            couponCode: null,
            discountAmount: 0,
            totalPrice: 0,
            netTaxable: 0,
            gstTax: 0,
            grossBase: 0,
            rateUnit: 0,
            amountPaid: 0,
            amountDueAtHotel: 0,
            paymentMode: 'PAY_AT_HOTEL',
            commissionRate: 12,
            commissionAmount: 0,
            partnerNetPayout: 0
        };
    }

    // 1. Room quantity, variant & explicit hourly metadata
    let roomCount = 1;
    let variantIdx = 0;
    let explicitStayType: string | null = null;
    let explicitDurationHours: number | null = null;
    try {
        if (booking.roomDetails) {
            const parsed = typeof booking.roomDetails === 'string' ? JSON.parse(booking.roomDetails) : booking.roomDetails;
            if (Array.isArray(parsed) && parsed.length > 0) {
                roomCount = parsed.reduce((sum: number, it: any) => sum + (Number(it.quantity) || 1), 0) || 1;
                if (parsed[0]?.variantIdx !== undefined) {
                    variantIdx = Number(parsed[0].variantIdx);
                }
                if (parsed[0]?.stayType) explicitStayType = String(parsed[0].stayType);
                if (parsed[0]?.durationHours || parsed[0]?.duration) {
                    const d = Number(parsed[0].durationHours || parsed[0].duration);
                    if (!isNaN(d) && d > 0) explicitDurationHours = d;
                }
            }
        }
    } catch {
        roomCount = 1;
    }

    const notesStr = booking.internalNotes || "";
    const notesHourlyMatch = notesStr.match(/STAY:HOURLY_(\d+)H/i);
    if (!explicitDurationHours && notesHourlyMatch) {
        explicitDurationHours = Number(notesHourlyMatch[1]);
        explicitStayType = 'hourly';
    }

    // 2. Dates & duration
    const checkIn = booking.checkIn ? new Date(booking.checkIn) : null;
    const checkOut = booking.checkOut ? new Date(booking.checkOut) : null;
    const diffMs = (checkIn && checkOut && !isNaN(checkIn.getTime()) && !isNaN(checkOut.getTime()))
        ? Math.max(0, checkOut.getTime() - checkIn.getTime())
        : 86400000;
    const rawHours = Math.round(diffMs / (1000 * 60 * 60));
    const isSameDayOrZeroDiff = diffMs < 24 * 60 * 60 * 1000;
    const isHourly = explicitStayType === 'hourly'
        || !!(booking.room?.isHourlyEnabled && isSameDayOrZeroDiff)
        || diffMs === 0;

    // 3. Meal Plan
    const specialReq = (booking.specialRequests || "").toLowerCase();
    const hasBreakfast = variantIdx === 1 || specialReq.includes("breakfast") || (booking.room?.variants && typeof booking.room.variants === 'string' && booking.room.variants.toLowerCase().includes("breakfast") && variantIdx === 1);
    const mealPlan = hasBreakfast ? "Breakfast Included" : "Room Only";

    // 4. Notes & Coupon extraction
    const couponMatch = notesStr.match(/Coupon:\s*([^|]+)/i);
    const discountMatch = notesStr.match(/Discount:\s*₹?(\d+)/i);
    const couponCode = couponMatch && couponMatch[1]?.trim() !== "None" && couponMatch[1]?.trim() !== "" 
        ? couponMatch[1].trim() 
        : null;
    const discountAmount = discountMatch ? Number(discountMatch[1]) : 0;

    // 5. Financials
    const totalPrice = Math.max(0, Number(booking.totalPrice) || 0);
    // Platform tax standard is 5% GST inclusive
    const netTaxable = Math.max(0, Math.round(totalPrice / 1.05));
    const gstTax = Math.max(0, totalPrice - netTaxable);
    const grossBase = netTaxable + discountAmount;

    // Resolve true hourly duration: explicit metadata -> checkOut-checkIn hours (>0) -> match room hourlyRates against grossBase -> fallback 3h
    let durationHours = 24;
    if (isHourly) {
        if (explicitDurationHours) {
            durationHours = explicitDurationHours;
        } else if (rawHours >= 2 && rawHours < 24) {
            durationHours = rawHours;
        } else {
            // Backwards compatibility for legacy hourly bookings saved with checkIn === checkOut
            let matchedHours: number | null = null;
            try {
                const hrRaw = booking.room?.hourlyRates;
                const hrObj = typeof hrRaw === 'string' ? JSON.parse(hrRaw || '{}') : (hrRaw || {});
                const perRoomBase = grossBase / Math.max(1, roomCount);
                const perRoomTotal = totalPrice / Math.max(1, roomCount);
                let bestDiff = Infinity;
                for (const [k, v] of Object.entries(hrObj)) {
                    const hrs = parseInt(k, 10);
                    const price = Number(v);
                    if (!isNaN(hrs) && hrs > 0 && !isNaN(price) && price > 0) {
                        const diff = Math.min(Math.abs(price - perRoomBase), Math.abs(price - perRoomTotal));
                        if (diff < bestDiff) {
                            bestDiff = diff;
                            matchedHours = hrs;
                        }
                    }
                }
            } catch { /* ignore */ }
            durationHours = matchedHours || (rawHours >= 1 ? rawHours : 3);
        }
    } else {
        durationHours = Math.max(24, rawHours);
    }
    const nights = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));

    let timeWindow: string | null = null;
    if (isHourly && booking.arrivalTime && typeof booking.arrivalTime === 'string') {
        const clean = booking.arrivalTime.trim();
        const m = clean.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
        if (m) {
            let h = parseInt(m[1], 10);
            const min = parseInt(m[2], 10);
            const mer = m[3] ? m[3].toUpperCase() : null;
            if (mer === 'PM' && h < 12) h += 12;
            if (mer === 'AM' && h === 12) h = 0;
            const fmt = (totalMins: number) => {
                const norm = ((totalMins % 1440) + 1440) % 1440;
                const hh = Math.floor(norm / 60);
                const mm = norm % 60;
                const ap = hh >= 12 ? 'PM' : 'AM';
                const h12 = hh % 12 === 0 ? 12 : hh % 12;
                return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${ap}`;
            };
            const startMins = h * 60 + min;
            timeWindow = `${fmt(startMins)} → ${fmt(startMins + durationHours * 60)}`;
        } else {
            timeWindow = clean;
        }
    }
    
    // Per-unit base rate
    const unitsCount = isHourly ? roomCount : (roomCount * nights);
    const rateUnit = unitsCount > 0 ? Math.round(grossBase / unitsCount) : grossBase;

    const amountPaid = Math.max(0, Number(booking.amountPaid) || 0);
    const amountDueAtHotel = Math.max(0, totalPrice - amountPaid);
    const paymentMode = amountPaid === 0 
        ? 'PAY_AT_HOTEL' 
        : (amountPaid >= totalPrice ? 'FULL_ONLINE' : 'PARTIAL');

    // 6. Commission & Revenue Split (Default: 12% Platform Commission)
    const commissionRate = Number(booking.hotel?.commissionRate) || 12;
    const commissionAmount = Math.round(totalPrice * (commissionRate / 100));
    const partnerNetPayout = Math.max(0, totalPrice - commissionAmount);

    return {
        roomCount,
        variantIdx,
        nights,
        durationHours,
        isHourly,
        timeWindow,
        mealPlan,
        specialRequests: booking.specialRequests,
        internalNotes: booking.internalNotes,
        couponCode,
        discountAmount,
        totalPrice,
        netTaxable,
        gstTax,
        grossBase,
        rateUnit,
        amountPaid,
        amountDueAtHotel,
        paymentMode,
        commissionRate,
        commissionAmount,
        partnerNetPayout
    };
}
