const prisma = require('../config/db');
const { ALL_DESTINATIONS } = require('../config/destinations');

const toValidDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
};

const nightsBetween = (checkIn, checkOut) => {
    return Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
};

const LIST_ROOM_SELECT = {
    select: {
        id: true,
        name: true,
        pricePerNight: true,
        isHourlyEnabled: true,
        hourlyRates: true,
        maxOccupancy: true,
        status: true,
        totalInventory: true,
        variants: true,
    }
};

const slimHotelListPayload = (hotels) => {
    return (hotels || []).map((h) => {
        let parsedImgs = [];
        if (h.images) {
            try {
                const arr = typeof h.images === 'string' ? JSON.parse(h.images) : h.images;
                if (Array.isArray(arr)) {
                    // Keep up to 3 HTTP(S) image URLs for list cards; skip multi-MB inline base64 blobs
                    parsedImgs = arr
                        .filter((u) => typeof u === 'string' && !u.startsWith('data:image/') && u.length < 1500)
                        .slice(0, 3);
                }
            } catch (_) { }
        }
        const safeThumbnail =
            typeof h.thumbnail === 'string' && !h.thumbnail.startsWith('data:image/') && h.thumbnail.length < 1500
                ? h.thumbnail
                : (parsedImgs[0] || null);
        return {
            ...h,
            thumbnail: safeThumbnail,
            images: JSON.stringify(parsedImgs),
        };
    });
};

// @desc    Get all hotels
// @route   GET /api/hotels
// @access  Public
exports.getHotels = async (req, res, next) => {
    try {
        console.log("Fetching hotels from database...");
        const { city, listingType, limit, page } = req.query;
        const parsedLimit = limit === "all" ? undefined : (parseInt(limit) > 0 ? parseInt(limit) : 20);
        const parsedPage = parseInt(page) > 0 ? parseInt(page) : 1;
        const parsedSkip = parsedLimit ? (parsedPage - 1) * parsedLimit : undefined;
        const whereClause = {};
        if (city && city !== "All" && city !== "India") {
            whereClause.city = { contains: city };
        }
        if (listingType) {
            whereClause.listingType = listingType;
        }
        let hotels;
        try {
            hotels = await prisma.hotel.findMany({
                where: whereClause,
                select: {
                    id: true,
                    name: true,
                    tagline: true,
                    city: true,
                    address: true,
                    pricePerNight: true,
                    starRating: true,
                    guestRating: true,
                    reviewCount: true,
                    thumbnail: true,
                    images: true,
                    amenities: true,
                    isFeatured: true,
                    isTrending: true,
                    isActive: true,
                    qualityScore: true,
                    listingType: true,
                    contactPhone: true,
                    contactEmail: true,
                    contactPerson: true,
                    websiteUrl: true,
                    callClicks: true,
                    viewCount: true,
                    bookingUrl: true,
                    bookingPrice: true,
                    mmtUrl: true,
                    mmtPrice: true,
                    otaCurrency: true,
                    otaLastFetchedAt: true,
                    room: LIST_ROOM_SELECT,
                    coupon: true
                },
                orderBy: [
                    { isFeatured: 'desc' },
                    { listingType: 'asc' }, // 'bookable' comes before 'directory'
                    { id: 'desc' }
                ],
                skip: parsedSkip,
                take: parsedLimit
            });
        } catch (findErr) {
            console.warn("[getHotels] Prisma findMany failed, falling back to raw SQL:", findErr.message);
            let sql = "SELECT * FROM hotel WHERE 1=1";
            const params = [];
            if (city && city !== "All" && city !== "India") {
                sql += " AND city LIKE ?";
                params.push(`%${city}%`);
            }
            if (listingType) {
                sql += " AND listingType = ?";
                params.push(listingType);
            }
            sql += ` ORDER BY isFeatured DESC, listingType ASC, id DESC LIMIT ${parsedLimit || 1000}`;
            hotels = await prisma.$queryRawUnsafe(sql, ...params);
        }
        const slimmed = slimHotelListPayload(hotels);
        const count = slimmed.length;
        console.log(`Found ${count} hotels.`);
        res.status(200).json({ success: true, count, data: slimmed });
    } catch (err) {
        console.error("DATABASE_ERROR:", err);
        res.status(500).json({ success: false, message: "Database Connection Error", error: err.message });
    }
};

// @desc    Advanced search for hotels with strong algorithm
// @route   GET /api/hotels/search
// @access  Public
exports.searchHotels = async (req, res, next) => {
    try {
        const { 
            city, 
            checkIn, 
            checkOut, 
            adults, 
            children, 
            rooms, 
            stayType,
            page,
            limit,
            minPrice,
            maxPrice,
            starRatings,
            guestRatingMin,
            amenities,
            searchQuery,
            sort
        } = req.query;
        const totalGuests = parseInt(adults || 2) + parseInt(children || 0);
        const requiredRooms = parseInt(rooms || 1);
        const checkInDate = toValidDate(checkIn);
        const checkOutDate = toValidDate(checkOut);
        if (checkInDate) checkInDate.setUTCHours(0, 0, 0, 0);
        if (checkOutDate) checkOutDate.setUTCHours(0, 0, 0, 0);
        const hasStayDates = checkInDate && checkOutDate && checkOutDate > checkInDate;
        const nights = hasStayDates ? nightsBetween(checkInDate, checkOutDate) : 1;

        // 1. Initial Filtering by City and Room Capacity
        const whereClause = {};

        let linkedHotelIds = null;
        if (req.query.destination_index !== undefined || req.query.collection_index !== undefined) {
            try {
                const configRows = await prisma.homepage_config.findMany();
                const config = {};
                configRows.forEach(row => {
                    try {
                        config[row.key] = JSON.parse(row.value);
                    } catch (_) {
                        config[row.key] = row.value;
                    }
                });

                if (req.query.destination_index !== undefined) {
                    const destIndex = parseInt(req.query.destination_index);
                    const isHourlySearch = req.query.stayType === 'hourly' || req.query.isHourly === 'true';
                    const targetDestinations = isHourlySearch ? (config.hourly_destinations || config.destinations || []) : (config.destinations || []);
                    if (targetDestinations && targetDestinations[destIndex] && targetDestinations[destIndex].linkedHotelIds) {
                        linkedHotelIds = targetDestinations[destIndex].linkedHotelIds.map(id => parseInt(id));
                    }
                } else if (req.query.collection_index !== undefined) {
                    const collIndex = parseInt(req.query.collection_index);
                    if (config.collections && config.collections[collIndex] && config.collections[collIndex].linkedHotelIds) {
                        linkedHotelIds = config.collections[collIndex].linkedHotelIds.map(id => parseInt(id));
                    }
                }
            } catch (err) {
                console.error("Error reading homepage config for search filtering:", err);
            }
        }

        if (linkedHotelIds !== null && linkedHotelIds.length > 0) {
            whereClause.id = { in: linkedHotelIds };
        } else {
            if (city && city !== "All" && city !== "India") {
                const lowerCity = city.trim().toLowerCase();
                if (lowerCity.includes('delhi')) {
                    whereClause.OR = [
                        { city: { contains: 'delhi' } },
                        { city: { contains: 'Delhi' } },
                        { address: { contains: 'delhi' } },
                        { address: { contains: 'Delhi' } }
                    ];
                } else if (lowerCity.includes('bangalore') || lowerCity.includes('bengaluru')) {
                    whereClause.OR = [
                        { city: { contains: 'Bangalore' } },
                        { city: { contains: 'Bengaluru' } },
                        { address: { contains: 'Bangalore' } },
                        { address: { contains: 'Bengaluru' } }
                    ];
                } else if (lowerCity.includes('kochi') || lowerCity.includes('cochin')) {
                    whereClause.OR = [
                        { city: { contains: 'Kochi' } },
                        { city: { contains: 'Cochin' } },
                        { address: { contains: 'Kochi' } },
                        { address: { contains: 'Cochin' } }
                    ];
                } else if (lowerCity.includes('mumbai') || lowerCity.includes('bombay')) {
                    whereClause.OR = [
                        { city: { contains: 'Mumbai' } },
                        { city: { contains: 'Bombay' } },
                        { address: { contains: 'Mumbai' } },
                        { address: { contains: 'Bombay' } }
                    ];
                } else if (lowerCity.includes('goa')) {
                    whereClause.OR = [
                        { city: { contains: 'Goa' } },
                        { address: { contains: 'Goa' } }
                    ];
                } else if (lowerCity.includes('agra')) {
                    whereClause.OR = [
                        { city: { contains: 'Agra' } },
                        { address: { contains: 'Agra' } }
                    ];
                } else {
                    const cleanWords = city.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
                    if (cleanWords.length > 0) {
                        whereClause.OR = cleanWords.flatMap(term => [
                            { city: { contains: term } },
                            { address: { contains: term } },
                            { name: { contains: term } }
                        ]);
                    } else {
                        whereClause.OR = [
                            { city: { contains: city.trim() } },
                            { address: { contains: city.trim() } }
                        ];
                    }
                }
            }
        }

        // Must have rooms that can fit the guests AND match stay type
        const hasExplicitAdults = req.query.adults !== undefined && req.query.adults !== null && req.query.adults !== '';
        const roomFilter = {};
        if (hasExplicitAdults) {
            const perRoomCap = Math.ceil(totalGuests / requiredRooms);
            roomFilter.maxOccupancy = { gte: perRoomCap };
        }
        if (stayType === 'hourly') {
            roomFilter.isHourlyEnabled = true;
        } else if (stayType === 'nightly') {
            roomFilter.isHourlyEnabled = false;
        }
        // stayType undefined/both => no extra filter (show all)
        whereClause.room = { some: roomFilter };

        // Extra Filters
        if (minPrice || maxPrice) {
            whereClause.pricePerNight = {};
            if (minPrice) {
                whereClause.pricePerNight.gte = parseFloat(minPrice);
            }
            if (maxPrice && maxPrice !== 'Infinity' && maxPrice !== '50000') {
                whereClause.pricePerNight.lte = parseFloat(maxPrice);
            }
        }

        if (starRatings) {
            const ratings = starRatings.split(',').map(r => parseInt(r.trim())).filter(Number.isInteger);
            if (ratings.length > 0) {
                whereClause.starRating = { in: ratings };
            }
        }

        if (guestRatingMin) {
            whereClause.guestRating = { gte: parseFloat(guestRatingMin) };
        }

        if (amenities) {
            const amenityList = amenities.split(',').map(a => a.trim()).filter(Boolean);
            if (amenityList.length > 0) {
                if (!whereClause.AND) {
                    whereClause.AND = [];
                } else if (!Array.isArray(whereClause.AND)) {
                    whereClause.AND = [whereClause.AND];
                }
                amenityList.forEach(amenity => {
                    whereClause.AND.push({
                        amenities: { contains: amenity }
                    });
                });
            }
        }

        if (searchQuery) {
            const cleanQuery = searchQuery.trim();
            if (cleanQuery) {
                if (!whereClause.AND) {
                    whereClause.AND = [];
                } else if (!Array.isArray(whereClause.AND)) {
                    whereClause.AND = [whereClause.AND];
                }
                whereClause.AND.push({
                    OR: [
                        { name: { contains: cleanQuery } },
                        { city: { contains: cleanQuery } },
                        { address: { contains: cleanQuery } }
                    ]
                });
            }
        }

        let hotels;
        try {
            hotels = await prisma.hotel.findMany({
                where: whereClause,
                select: {
                    id: true,
                    name: true,
                    tagline: true,
                    city: true,
                    address: true,
                    pricePerNight: true,
                    starRating: true,
                    guestRating: true,
                    reviewCount: true,
                    thumbnail: true,
                    images: true,
                    amenities: true,
                    isFeatured: true,
                    isTrending: true,
                    isActive: true,
                    qualityScore: true,
                    room: LIST_ROOM_SELECT,
                    coupon: true
                }
            });
        } catch (searchErr) {
            console.warn("[searchHotels] Prisma findMany failed, falling back to safe query:", searchErr.message);
            hotels = await prisma.hotel.findMany({
                where: {
                    isActive: true
                },
                include: {
                    room: LIST_ROOM_SELECT,
                    coupon: true
                },
                take: 50
            });
        }

        const availableHotels = [];

        if (hasStayDates && hotels.length > 0) {
            const roomIds = hotels.flatMap(h => h.room.map(r => r.id));

            // Bulk fetch daily rates
            const allRates = await prisma.dailyrate.findMany({
                where: {
                    roomId: { in: roomIds },
                    date: {
                        gte: checkInDate,
                        lt: checkOutDate
                    }
                }
            });

            const rateMap = {};
            allRates.forEach(rate => {
                const dateKey = rate.date.toISOString().split('T')[0];
                rateMap[`${rate.roomId}_${dateKey}`] = rate;
            });

            // Bulk fetch bookings
            const allBookings = await prisma.booking.findMany({
                where: {
                    roomId: { in: roomIds },
                    checkIn: { lt: checkOutDate },
                    checkOut: { gt: checkInDate },
                    OR: [
                        { status: { in: ['confirmed', 'checked-in', 'paid'] } },
                        {
                            AND: [
                                { status: 'held' },
                                { holdExpiresAt: { gt: new Date() } }
                            ]
                        }
                    ]
                }
            });

            const bookingsByRoom = {};
            roomIds.forEach(id => {
                bookingsByRoom[id] = [];
            });
            allBookings.forEach(booking => {
                if (bookingsByRoom[booking.roomId]) {
                    bookingsByRoom[booking.roomId].push(booking);
                }
            });

            for (const hotel of hotels) {
                let availableRoomTypes = hotel.room.filter(room => {
                    const hasExplicitAdults = req.query.adults !== undefined && req.query.adults !== null && req.query.adults !== '';
                    const perRoomCapacity = Math.ceil(totalGuests / requiredRooms);
                    const capacityOk = room.status !== 'inactive' && room.status !== 'maintenance' && (!hasExplicitAdults || room.maxOccupancy >= perRoomCapacity);
                    if (!capacityOk) return false;
                    if (stayType === 'hourly') return room.isHourlyEnabled === true;
                    if (stayType === 'nightly') return room.isHourlyEnabled !== true;
                    return true; // both or undefined
                });

                const checkedRooms = [];

                for (const room of availableRoomTypes) {
                    let minAvailable = room.totalInventory || 1;
                    let totalStayPrice = 0;

                    for (let i = 0; i < nights; i++) {
                        const currentDay = new Date(checkInDate);
                        currentDay.setUTCDate(currentDay.getUTCDate() + i);
                        currentDay.setUTCHours(0, 0, 0, 0);

                        const nextDay = new Date(currentDay);
                        nextDay.setUTCDate(nextDay.getUTCDate() + 1);

                        const dayKey = currentDay.toISOString().split('T')[0];
                        const override = rateMap[`${room.id}_${dayKey}`];
                        const dayLimit = override ? override.available : (room.totalInventory || 1);

                        const bookings = (bookingsByRoom[room.id] || []).filter(b => {
                            return b.checkIn < nextDay && b.checkOut > currentDay;
                        });

                        const bookedCount = bookings.reduce((count, booking) => {
                            try {
                                if (booking.roomDetails) {
                                    const details = JSON.parse(booking.roomDetails);
                                    const roomInfo = details.find(item => parseInt(item.id) === room.id);
                                    if (roomInfo) return count + (parseInt(roomInfo.quantity) || 1);
                                }
                            } catch (err) {}
                            return count + 1;
                        }, 0);

                        minAvailable = Math.min(minAvailable, Math.max(0, dayLimit - bookedCount));
                        totalStayPrice += override ? override.price : room.pricePerNight;
                    }

                    if (minAvailable >= requiredRooms) {
                        checkedRooms.push({
                            ...room,
                            availableUnits: minAvailable,
                            dynamicPricePerNight: totalStayPrice / nights
                        });
                    }
                }

                availableRoomTypes = checkedRooms;

                if (availableRoomTypes.length > 0) {
                    availableHotels.push({
                        ...hotel,
                        room: availableRoomTypes,
                        lowestAvailablePrice: Math.min(...availableRoomTypes.map(room => room.dynamicPricePerNight || room.pricePerNight))
                    });
                }
            }
        } else {
            // No stay dates or no hotels
            for (const hotel of hotels) {
                let availableRoomTypes = hotel.room.filter(room => {
                    const hasExplicitAdults = req.query.adults !== undefined && req.query.adults !== null && req.query.adults !== '';
                    const perRoomCapacity = Math.ceil(totalGuests / requiredRooms);
                    const capacityOk = room.status !== 'inactive' && room.status !== 'maintenance' && (!hasExplicitAdults || room.maxOccupancy >= perRoomCapacity);
                    if (!capacityOk) return false;
                    if (stayType === 'hourly') return room.isHourlyEnabled === true;
                    if (stayType === 'nightly') return room.isHourlyEnabled !== true;
                    return true; // both or undefined
                });

                if (availableRoomTypes.length > 0) {
                    availableHotels.push({
                        ...hotel,
                        room: availableRoomTypes,
                        lowestAvailablePrice: Math.min(...availableRoomTypes.map(room => room.pricePerNight))
                    });
                }
            }
        }

        // 3. Sorting & Ranking
        let sortedHotels = [...availableHotels];

        if (sort === "price_asc") {
            sortedHotels.sort((a, b) => (a.lowestAvailablePrice || a.pricePerNight) - (b.lowestAvailablePrice || b.pricePerNight));
        } else if (sort === "price_desc") {
            sortedHotels.sort((a, b) => (b.lowestAvailablePrice || b.pricePerNight) - (a.lowestAvailablePrice || a.pricePerNight));
        } else if (sort === "rating") {
            sortedHotels.sort((a, b) => (b.guestRating || 0) - (a.guestRating || 0));
        } else {
            // Default "recommended": use rankScore
            sortedHotels = sortedHotels.map(hotel => {
                let rankScore = (hotel.qualityScore || 85) * 0.5;
                if (hotel.isFeatured) rankScore += 30;
                rankScore += (hotel.guestRating || 0) * 4;
                if (hotel.isTrending) rankScore += 10;
                return { ...hotel, rankScore };
            }).sort((a, b) => b.rankScore - a.rankScore);
        }

        // 4. In-Memory Pagination
        const totalCount = sortedHotels.length;
        const pageNum = parseInt(page || 1);
        const limitNum = parseInt(limit || 12);
        const skip = (pageNum - 1) * limitNum;
        const paginatedHotels = sortedHotels.slice(skip, skip + limitNum);

        res.status(200).json({ 
            success: true, 
            count: totalCount, 
            data: paginatedHotels,
            hasMore: (skip + limitNum) < totalCount
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

const resolveHotelId = async (idOrSlug) => {
    if (!idOrSlug) return null;
    const trimmed = String(idOrSlug).trim();

    const slugify = (text) => {
        return text
            .toString()
            .toLowerCase()
            .trim()
            .replace(/\s+/g, '-')
            .replace(/[^\w\-]+/g, '')
            .replace(/\-\-+/g, '-')
            .replace(/^-+/, '')
            .replace(/-+$/, '');
    };

    const parsedId = parseInt(trimmed);
    if (!isNaN(parsedId) && String(parsedId) === trimmed) {
        return parsedId;
    }
    
    const hotels = await prisma.hotel.findMany({
        select: { id: true, name: true }
    });
    
    const cleanQuery = slugify(trimmed);
    const target = hotels.find(h => slugify(h.name) === cleanQuery || slugify(h.name) === trimmed);
    if (target) return target.id;
    
    // Fuzzy matching fallback
    const normalizedQuery = cleanQuery.replace(/-/g, ' ');
    const fuzzyTarget = hotels.find(h => {
        const hName = h.name.toLowerCase();
        return hName.includes(normalizedQuery) || normalizedQuery.includes(hName);
    });
    if (fuzzyTarget) return fuzzyTarget.id;

    // If string started with ID (e.g. 108-hotel-name)
    if (!isNaN(parsedId)) {
        const byId = hotels.find(h => h.id === parsedId);
        if (byId) return byId.id;
    }

    return null;
};

// @desc    Get single hotel
// @route   GET /api/hotels/:id
// @access  Public
exports.getHotel = async (req, res, next) => {
    try {
        const hotelId = await resolveHotelId(req.params.id);
        if (!hotelId) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }
        const hotel = await prisma.hotel.findUnique({
            where: { id: hotelId },
            include: {
                room: {
                    select: {
                        id: true, name: true, bedConfiguration: true,
                        sizeM2: true, maxOccupancy: true, pricePerNight: true,
                        minPrice: true, maxPrice: true, variants: true, roomPolicies: true,
                        weeklyDiscount: true, monthlyDiscount: true,
                        amenities: true, images: true, highlights: true, trustPoints: true,
                        description: true, hotelId: true,
                        createdAt: true, updatedAt: true,
                        isHourlyEnabled: true, hourlyRates: true
                    }
                },
                review: {
                    include: {
                        user: {
                            select: {
                                name: true
                            }
                        }
                    }
                },
                coupon: true
            }
        });

        if (!hotel) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }

        // Augment with raw directory fields so listingType & OTA price comparison fields are guaranteed
        try {
            const rawRows = await prisma.$queryRawUnsafe(
                `SELECT listingType, contactPhone, contactEmail, contactPerson, websiteUrl, callClicks, viewCount, bookingUrl, bookingPrice, mmtUrl, mmtPrice, otaCurrency, otaLastFetchedAt FROM hotel WHERE id = ?`,
                hotelId
            );
            if (rawRows && rawRows.length > 0) {
                Object.assign(hotel, rawRows[0]);
            }
        } catch (rawErr) {
            console.warn("[getHotel] Raw directory augment error:", rawErr.message);
        }

        const formattedReviews = (hotel.review || []).map(r => ({
            ...r,
            reply: r.partnerReply
        }));

        const hotelData = {
            ...hotel,
            review: formattedReviews,
            reviews: formattedReviews
        };

        res.status(200).json({ success: true, data: hotelData });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Create new hotel
// @route   POST /api/hotels
// @access  Private (Hotel Admin, Super Admin)
exports.createHotel = async (req, res, next) => {
    try {
        // Check if user is hotel_admin or super_admin
        if (req.user.role !== 'hotel_admin' && req.user.role !== 'super_admin') {
            return res.status(403).json({ success: false, message: 'Not authorized to create a hotel' });
        }

        const { 
            name, tagline, description, city, address, pricePerNight, 
            starRating, thumbnail, images, amenities,
            dining, wellness, faqs, safety, policies, mainAmenities,
            isDraft
        } = req.body;

        if (!name || !String(name).trim()) {
            return res.status(400).json({ success: false, message: 'Property name is required' });
        }

        if (!city || !String(city).trim()) {
            return res.status(400).json({ success: false, message: 'City is required' });
        }

        if (!address || !String(address).trim()) {
            return res.status(400).json({ success: false, message: 'Address is required' });
        }

        const draftMode = isDraft === true || isDraft === 'true';
        const safeJson = (value, fallback) => {
            if (value === undefined || value === null || value === '') return fallback;
            return typeof value === 'string' ? value : JSON.stringify(value);
        };

        const hotel = await prisma.hotel.create({
            data: {
                name: String(name).trim(),
                tagline: tagline || "New property setup in progress",
                description: description || "This property is being set up by the partner.",
                city: String(city).trim(),
                address: String(address).trim(),
                pricePerNight: parseFloat(pricePerNight) || 0,
                starRating: parseInt(starRating) || 3,
                thumbnail: thumbnail || null,
                images: safeJson(images, '[]'),
                amenities: safeJson(amenities, '[]'),
                dining: safeJson(dining, '[]'),
                wellness: safeJson(wellness, '[]'),
                faqs: safeJson(faqs, '[]'),
                safety: safeJson(safety, '[]'),
                policies: safeJson(policies, '[]'),
                mainAmenities: safeJson(mainAmenities, '[]'),
                isActive: draftMode ? false : true,
                badges: draftMode ? JSON.stringify(['Draft']) : undefined,
                userId: req.user.id
            },
        });

        res.status(201).json({ success: true, data: hotel });
    } catch (err) {
        console.error("CREATE_HOTEL_ERROR:", err);
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Update hotel
// @route   PUT /api/hotels/:id
// @access  Private (Hotel Admin, Super Admin)
exports.updateHotel = async (req, res, next) => {
    try {
        const rawId = req.params.id || req.body._hotelId || req.body.hotelId || req.body.id;
        const hotelId = parseInt(String(rawId || '0'));
        let hotel = await prisma.hotel.findUnique({
            where: { id: hotelId }
        });

        if (!hotel) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }

        // Make sure user is hotel owner or super admin / admin
        const isSuperAdmin = ['super_admin', 'superadmin', 'admin'].includes(req.user.role);
        const isOwner = hotel.userId === req.user.id;
        if (!isSuperAdmin && !isOwner) {
            return res.status(403).json({ success: false, message: 'Not authorized to update this hotel' });
        }

        // Filter req.body to only include valid hotel fields
        const validFields = [
            'name', 'tagline', 'description', 'city', 'address', 
            'pricePerNight', 'starRating', 'thumbnail', 'images', 
            'amenities', 'isFeatured', 'isTrending', 'dining', 
            'wellness', 'faqs', 'safety', 'policies', 'hotelUsername',
            'mainAmenities', 'badges', 'bookingAcceptanceRate', 'cancellationRate',
            'complaintsCount', 'noShowRate', 'qualityScore', 'responseSpeed'
        ];

        const updateData = {};
        Object.keys(req.body).forEach(key => {
            if (validFields.includes(key)) {
                updateData[key] = req.body[key];
            }
        });

        // Ensure numeric fields are correctly typed
        if (updateData.pricePerNight !== undefined) updateData.pricePerNight = parseFloat(updateData.pricePerNight);
        if (updateData.starRating !== undefined) updateData.starRating = parseInt(updateData.starRating);
        if (updateData.qualityScore !== undefined) updateData.qualityScore = parseFloat(updateData.qualityScore);
        if (updateData.complaintsCount !== undefined) updateData.complaintsCount = parseInt(updateData.complaintsCount);
        if (updateData.bookingAcceptanceRate !== undefined) updateData.bookingAcceptanceRate = parseFloat(updateData.bookingAcceptanceRate);
        if (updateData.cancellationRate !== undefined) updateData.cancellationRate = parseFloat(updateData.cancellationRate);
        if (updateData.noShowRate !== undefined) updateData.noShowRate = parseFloat(updateData.noShowRate);

        // Ensure JSON fields are stringified if sent as objects
        const jsonFields = ['images', 'amenities', 'dining', 'wellness', 'faqs', 'safety', 'policies', 'mainAmenities', 'badges'];
        jsonFields.forEach(field => {
            if (updateData[field] && typeof updateData[field] !== 'string') {
                updateData[field] = JSON.stringify(updateData[field]);
            }
        });

        console.log("Updating hotel with data:", updateData);

        hotel = await prisma.hotel.update({
            where: { id: hotelId },
            data: updateData
        });

        res.status(200).json({ success: true, data: hotel });
    } catch (err) {
        console.error("UPDATE_HOTEL_ERROR:", err);
        res.status(500).json({ 
            success: false, 
            message: "Failed to update hotel", 
            error: err.message,
            stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
        });
    }
};

// @desc    Delete hotel
// @route   DELETE /api/hotels/:id
// @access  Private (Hotel Admin, Super Admin)
exports.deleteHotel = async (req, res, next) => {
    try {
        const hotelId = parseInt(req.params.id);
        const hotel = await prisma.hotel.findUnique({
            where: { id: hotelId }
        });

        if (!hotel) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }

        // Make sure user is hotel owner or super admin / admin
        const isSuperAdmin = ['super_admin', 'superadmin', 'admin'].includes(req.user.role);
        const isOwner = hotel.userId === req.user.id;
        if (!isSuperAdmin && !isOwner) {
            return res.status(403).json({ success: false, message: 'Not authorized to delete this hotel' });
        }

        await prisma.hotel.delete({
            where: { id: hotelId }
        });

        res.status(200).json({ success: true, data: {} });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Get hotels for logged in admin
// @route   GET /api/hotels/my-hotels
// @access  Private (Hotel Admin, Super Admin)
exports.getMyHotels = async (req, res, next) => {
    try {
        const includeBookings = req.query.includeBookings === 'true';
        const light = req.query.light === 'true';
        const queryHotelId = req.query.hotelId ? parseInt(req.query.hotelId) : undefined;

        let whereClause = { userId: req.user.id };
        if (['super_admin', 'superadmin', 'admin'].includes(req.user.role)) {
            whereClause = queryHotelId ? { id: queryHotelId } : {};
        } else if (queryHotelId) {
            whereClause = { id: queryHotelId, userId: req.user.id };
        }

        const hotels = await prisma.hotel.findMany({
            where: whereClause,
            include: { 
                room: {
                    select: {
                        id: true, name: true, bedConfiguration: true,
                        sizeM2: true, maxOccupancy: true, pricePerNight: true,
                        amenities: true, images: true, highlights: true, trustPoints: true,
                        description: true, hotelId: true,
                        variants: true, roomPolicies: true, minPrice: true, maxPrice: true,
                        weeklyDiscount: true, monthlyDiscount: true,
                        status: true, totalInventory: true, viewType: true, floorNumber: true,
                        isCornerRoom: true, capacityAdults: true, capacityChildren: true,
                        capacityInfants: true, extraMattress: true, extraBedCharge: true,
                        tags: true, isFeatured: true, displayPriority: true, videoUrl: true,
                        media360Url: true, minStay: true, maxStay: true, isInstantBooking: true,
                        advanceBookingDays: true, advancePayment: true, securityDeposit: true,
                        isRefundable: true, isTaxIncluded: true, weekendPricing: true,
                        seasonalPricing: true, addOns: true, petsAllowed: true,
                        smokingAllowed: true, alcoholAllowed: true, partyAllowed: true,
                        seoTitle: true, seoDescription: true, slug: true, isHourlyEnabled: true,
                        hourlyRates: true,
                        createdAt: true, updatedAt: true
                    }
                },
                review: {
                    include: {
                        user: {
                            select: { name: true }
                        }
                    }
                },
                ...(includeBookings ? { booking: {
                    include: {
                        user: { select: { name: true, email: true } },
                        room: { select: { id: true, name: true, isHourlyEnabled: true, hourlyRates: true } }
                    },
                    orderBy: { createdAt: 'desc' }
                } } : {})
            }
        });

        const hotelsWithRevenue = await Promise.all(hotels.map(async (hotel) => {
            const formattedReviews = (hotel.review || []).map(r => ({
                ...r,
                reply: r.partnerReply
            }));

            if (includeBookings) {
                const totalRevenue = (hotel.booking || [])
                    .filter(b => b.paymentStatus === 'paid')
                    .reduce((sum, b) => sum + b.totalPrice, 0);
                return { ...hotel, reviews: formattedReviews, totalRevenue };
            }

            if (light) {
                return { ...hotel, reviews: formattedReviews, totalRevenue: 0 };
            }

            const revenue = await prisma.booking.aggregate({
                where: { hotelId: hotel.id, paymentStatus: 'paid' },
                _sum: { totalPrice: true }
            });
            return { ...hotel, reviews: formattedReviews, totalRevenue: revenue._sum.totalPrice || 0 };
        }));

        res.status(200).json({
            success: true,
            count: hotelsWithRevenue.length,
            data: hotelsWithRevenue
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Create review for hotel
// @route   POST /api/hotels/:id/reviews
// @access  Private
exports.createReview = async (req, res, next) => {
    try {
        const hotelId = parseInt(req.params.id);
        const { rating, comment } = req.body;

        // Check if hotel exists
        const hotel = await prisma.hotel.findUnique({
            where: { id: hotelId }
        });

        if (!hotel) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }

        // Check if user has already reviewed this hotel
        const existingReview = await prisma.review.findUnique({
            where: {
                userId_hotelId: {
                    userId: req.user.id,
                    hotelId: hotelId
                }
            }
        });

        if (existingReview) {
            return res.status(400).json({ success: false, message: 'You have already reviewed this hotel' });
        }

        const cleanliness = req.body.cleanliness ? parseInt(req.body.cleanliness) : 5;
        const comfort = req.body.comfort ? parseInt(req.body.comfort) : 5;
        const location = req.body.location ? parseInt(req.body.location) : 5;
        const staff = req.body.staff ? parseInt(req.body.staff) : 5;
        const valueForMoney = req.body.valueForMoney ? parseInt(req.body.valueForMoney) : 5;

        const review = await prisma.review.create({
            data: {
                rating: parseInt(rating),
                comment,
                cleanliness,
                comfort,
                location,
                staff,
                valueForMoney,
                userId: req.user.id,
                hotelId: hotelId
            },
            include: {
                user: {
                    select: { name: true }
                }
            }
        });

        // Update hotel guestRating and reviewCount
        const reviews = await prisma.review.findMany({
            where: { hotelId: hotelId }
        });

        const totalRating = reviews.reduce((acc, r) => acc + r.rating, 0);
        const avgRating = totalRating / reviews.length;

        await prisma.hotel.update({
            where: { id: hotelId },
            data: {
                guestRating: avgRating,
                reviewCount: reviews.length
            }
        });

        res.status(201).json({ success: true, data: review });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Reply to a review
// @route   POST /api/hotels/:hotelId/reviews/:reviewId/reply
// @access  Private (Hotel Admin, Super Admin)
exports.replyToReview = async (req, res, next) => {
    try {
        const hotelId = parseInt(req.params.hotelId);
        const reviewId = parseInt(req.params.reviewId);
        const { reply } = req.body;

        const hotel = await prisma.hotel.findUnique({
            where: { id: hotelId }
        });

        const isSuperAdmin = ['super_admin', 'superadmin', 'admin'].includes(req.user.role);
        const isOwner = hotel.userId === req.user.id;
        if (!isSuperAdmin && !isOwner) {
            return res.status(403).json({ success: false, message: 'Not authorized to reply to reviews for this hotel' });
        }

        const updatedReview = await prisma.review.update({
            where: { id: reviewId },
            data: { partnerReply: reply }
        });

        res.status(200).json({ success: true, data: updatedReview });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// @desc    Get dynamic search suggestions for cities and hotels
// @route   GET /api/hotels/search-suggestions
// @access  Public
exports.getSearchSuggestions = async (req, res, next) => {
    try {
        const { query } = req.query;
        if (!query || !query.trim()) {
            return res.status(200).json({ success: true, data: [] });
        }

        const cleanQuery = query.trim().toLowerCase();

        // 1. Check curated destinations matching query or aliases
        const matchedDestinations = ALL_DESTINATIONS.filter(d => 
            d.label.toLowerCase().includes(cleanQuery) ||
            d.aliases.some(alias => alias.includes(cleanQuery) || cleanQuery.includes(alias))
        );

        let citySuggestions = matchedDestinations.slice(0, 4);

        // 2. If no curated destination matched, query DB for distinct cities/addresses
        if (citySuggestions.length === 0) {
            const matchingHotelsForCities = await prisma.hotel.findMany({
                where: {
                    OR: [
                        { city: { contains: cleanQuery } },
                        { address: { contains: cleanQuery } }
                    ],
                    isActive: true
                },
                select: {
                    city: true,
                    address: true
                },
                take: 20
            });

            const citiesSet = new Map();
            matchingHotelsForCities.forEach(h => {
                if (h.city) {
                    const rawCity = h.city.trim();
                    // Filter out test cities or garbage data
                    if (rawCity.length >= 3 && !/^\d+$/.test(rawCity) && !['fake', 'eeeeee'].includes(rawCity.toLowerCase())) {
                        const normalizedCity = rawCity.toLowerCase().includes('delhi') ? 'New Delhi' : rawCity;
                        const key = normalizedCity.toLowerCase();
                        if (!citiesSet.has(key)) {
                            citiesSet.set(key, {
                                id: `city-${key.replace(/[^a-z0-9]+/g, '-')}`,
                                label: normalizedCity,
                                queryCity: rawCity,
                                sublabel: normalizedCity === 'New Delhi' ? 'National Capital Region, India' : `${normalizedCity}, India`,
                                category: 'city',
                                emoji: '🏙️'
                            });
                        }
                    }
                }
            });

            citySuggestions = Array.from(citiesSet.values()).slice(0, 4);
        }

        // 3. Fetch matching hotels primarily by NAME
        let matchingHotels = await prisma.hotel.findMany({
            where: {
                name: { contains: cleanQuery },
                isActive: true
            },
            select: {
                id: true,
                name: true,
                city: true,
                address: true,
                thumbnail: true
            },
            take: 4
        });

        // If fewer than 2 hotels match by name and query matches a city, fetch top hotels in that city
        if (matchingHotels.length < 2 && citySuggestions.length > 0) {
            const cityTerm = citySuggestions[0].queryCity || cleanQuery;
            const cityHotels = await prisma.hotel.findMany({
                where: {
                    city: { contains: cityTerm },
                    isActive: true,
                    id: { notIn: matchingHotels.map(h => h.id) }
                },
                select: {
                    id: true,
                    name: true,
                    city: true,
                    address: true,
                    thumbnail: true
                },
                take: 4 - matchingHotels.length
            });
            matchingHotels = [...matchingHotels, ...cityHotels];
        }

        const hotelSuggestions = matchingHotels.map(h => {
            const cleanCity = (h.city && h.city.toLowerCase().includes('delhi')) ? 'New Delhi' : (h.city || 'India');
            return {
                id: String(h.id),
                label: h.name,
                sublabel: `${cleanCity}, India`,
                category: "hotel",
                thumbnail: h.thumbnail || undefined,
                emoji: "🏨"
            };
        });

        // Combine and limit
        const suggestions = [...citySuggestions.slice(0, 4), ...hotelSuggestions];

        res.status(200).json({ success: true, data: suggestions });
    } catch (err) {
        console.error("Error getting search suggestions:", err);
        res.status(500).json({ success: false, message: "Error getting suggestions", error: err.message });
    }
};

// @desc    Track click on call, email, or view for directory / bookable hotels
// @route   POST /api/hotels/:id/track-lead
// @access  Public
exports.trackHotelLead = async (req, res) => {
    try {
        const hotelId = await resolveHotelId(req.params.id);
        if (!hotelId) {
            return res.status(404).json({ success: false, message: 'Hotel not found' });
        }
        
        let action = 'view';
        if (typeof req.body === 'string') {
            try {
                const parsed = JSON.parse(req.body);
                action = parsed.action || 'view';
            } catch (_) {}
        } else if (req.body && req.body.action) {
            action = req.body.action;
        }

        // Validate allowed actions
        const validActions = ['call', 'email', 'view', 'ota_booking', 'ota_mmt'];
        if (!validActions.includes(action)) {
            action = 'view';
        }

        const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1').split(',')[0].trim();
        const userAgent = (req.headers['user-agent'] || '').slice(0, 500);
        const referrer = (req.headers['referer'] || req.headers['referrer'] || '').slice(0, 500);

        // Anti-spam de-duplication:
        // Ignore rapid duplicate clicks from the same IP within cooldown window
        const cooldownSeconds = action === 'view' ? 600 : 15; // 10 min for view, 15 sec for call/email
        const recentDuplicate = await prisma.$queryRawUnsafe(`
            SELECT id FROM hotel_lead_event 
            WHERE hotelId = ? AND action = ? AND ipAddress = ? AND createdAt >= DATE_SUB(NOW(), INTERVAL ? SECOND)
            LIMIT 1
        `, hotelId, action, ip, cooldownSeconds).catch(() => []);

        if (Array.isArray(recentDuplicate) && recentDuplicate.length > 0) {
            // Already counted recently from this IP - return success without inflating count
            const current = await prisma.hotel.findUnique({
                where: { id: hotelId },
                select: { id: true, name: true, callClicks: true, emailClicks: true, viewCount: true }
            });
            return res.status(200).json({ success: true, deduplicated: true, data: current });
        }

        // Record real verifiable lead event into audit log table
        await prisma.$executeRawUnsafe(`
            INSERT INTO hotel_lead_event (hotelId, action, ipAddress, userAgent, referrer)
            VALUES (?, ?, ?, ?, ?)
        `, hotelId, action, ip, userAgent, referrer).catch((e) => console.error('[Lead Log Error]', e.message));

        // Increment count on hotel model
        let updateData = {};
        if (action === 'call') {
            updateData = { callClicks: { increment: 1 } };
        } else if (action === 'email') {
            updateData = { emailClicks: { increment: 1 } };
        } else if (action === 'view') {
            updateData = { viewCount: { increment: 1 } };
        }

        let updated = null;
        if (Object.keys(updateData).length > 0) {
            updated = await prisma.hotel.update({
                where: { id: hotelId },
                data: updateData,
                select: { id: true, name: true, callClicks: true, emailClicks: true, viewCount: true }
            });
        }

        res.status(200).json({ success: true, data: updated });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
};

// Trigger deploy - fix paths and spaces in deploy.yml
