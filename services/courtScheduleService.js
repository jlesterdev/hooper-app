const db = require("../db/db");
const courtScheduleRepository = require("../repositories/courtScheduleRepository");
const cloudinaryService = require("./cloudinaryService");
const phAddressApiService = require("./phAddressApiService");

exports.createCourtSchedule = async function createCourtSchedule(body, organizerId) {
    const { name, photo, address = {}, schedule = {} } = body;
    const {
        street, regionCode, provinceCode, cityCode, barangayCode, zip, country, mapLink
    } = address;
    const { date, timeStart, timeEnd, price, maxPlayers } = schedule;

    // ── Validation ──
    if (!name || !street || !regionCode || !cityCode || !barangayCode ||
        !date || !timeStart || !timeEnd || price === undefined || maxPlayers === undefined) {
        throw new Error("Please fill in every field, including the full address, before listing your court.");
    }

    const priceNum = Number(price);
    const maxPlayersNum = parseInt(maxPlayers, 10);

    if (isNaN(priceNum) || priceNum < 0) {
        throw new Error("Price per head can't be negative.");
    }
    if (isNaN(maxPlayersNum) || maxPlayersNum < 2) {
        throw new Error("Max players should be at least 2.");
    }
    if (timeEnd <= timeStart) {
        throw new Error("End time must be after start time.");
    }

    let photoUrl = null;
    if (photo) {
        photoUrl = await cloudinaryService.uploadCourtPhoto(photo);
    }

    const client = await db.connect();

    try {
        await client.query("BEGIN");

        // ── Region lookup, with backfill from the external PH address dataset ──
        let regionResult = await courtScheduleRepository.getRegionByCode(client, regionCode);
        if (regionResult.rows.length === 0) {
            const externalRegion = await phAddressApiService.findRegionByCode(regionCode);
            if (!externalRegion) {
                throw new Error("Invalid region selected.");
            }
            await courtScheduleRepository.insertRegion(client, {
                regionCode: externalRegion.region_code,
                regionName: externalRegion.region_name
            });
            regionResult = await courtScheduleRepository.getRegionByCode(client, regionCode);
            if (regionResult.rows.length === 0) {
                throw new Error("Invalid region selected.");
            }
        }

        // ── Province lookup (nullable — frontend sends regionCode as a placeholder for NCR) ──
        let finalProvinceCode = null;
        if (provinceCode && provinceCode !== regionCode) {
            let provinceResult = await courtScheduleRepository.getProvinceByCode(client, provinceCode);
            if (provinceResult.rows.length === 0) {
                const externalProvince = await phAddressApiService.findProvinceByCode(provinceCode);
                if (!externalProvince) {
                    throw new Error("Invalid province selected.");
                }
                await courtScheduleRepository.insertProvince(client, {
                    provinceCode: externalProvince.province_code,
                    provinceName: externalProvince.province_name,
                    regionCode: externalProvince.region_code
                });
                provinceResult = await courtScheduleRepository.getProvinceByCode(client, provinceCode);
                if (provinceResult.rows.length === 0) {
                    throw new Error("Invalid province selected.");
                }
            }
            finalProvinceCode = provinceCode;
        }

        // ── City lookup, with backfill ──
        let cityResult = await courtScheduleRepository.getCityByCode(client, cityCode);
        if (cityResult.rows.length === 0) {
            const externalCity = await phAddressApiService.findCityByCode(cityCode);
            if (!externalCity) {
                throw new Error("Invalid city selected.");
            }
            await courtScheduleRepository.insertCity(client, {
                cityCode: externalCity.city_code,
                cityName: externalCity.city_name,
                provinceCode: externalCity.province_code
            });
            cityResult = await courtScheduleRepository.getCityByCode(client, cityCode);
            if (cityResult.rows.length === 0) {
                throw new Error("Invalid city selected.");
            }
        }

        // ── Barangay lookup, with backfill ──
        let barangayResult = await courtScheduleRepository.getBarangayByCode(client, barangayCode);
        if (barangayResult.rows.length === 0) {
            const externalBarangay = await phAddressApiService.findBarangayByCode(barangayCode);
            if (!externalBarangay) {
                throw new Error("Invalid barangay selected.");
            }
            await courtScheduleRepository.insertBarangay(client, {
                brgyCode: externalBarangay.brgy_code,
                brgyName: externalBarangay.brgy_name,
                cityCode: externalBarangay.city_code
            });
            barangayResult = await courtScheduleRepository.getBarangayByCode(client, barangayCode);
            if (barangayResult.rows.length === 0) {
                throw new Error("Invalid barangay selected.");
            }
        }

        // ── Insert address ──
        const addressId = await courtScheduleRepository.insertAddress(client, {
            streetAddress: street,
            regionCode,
            provinceCode: finalProvinceCode,
            cityCode,
            barangayCode,
            zipCode: zip || null,
            country: country || "Philippines",
            mapLink
        });

        // ── Insert court ──
        const courtId = await courtScheduleRepository.insertCourt(client, {
            name,
            addressId,
            photoUrl,
        });

        // ── Insert court_schedule ──
        const scheduleRow = await courtScheduleRepository.insertCourtSchedule(client, {
            courtId,
            organizerId,
            eventDate: date,
            startTime: timeStart,
            endTime: timeEnd,
            pricePerHead: priceNum,
            maxPlayers: maxPlayersNum,
            slotsRemaining: maxPlayersNum,
        });

        await client.query("COMMIT");

        return {
            message: "Court has been scheduled!",
            court: { id: courtId, name, addressId, photoUrl },
            schedule: scheduleRow,
        };
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
};

exports.courtList = async function courtList({ eventDate, page = 1, limit = 20 } = {}) {
  const safeLimit = Math.min(Math.max(limit, 1), 100); // hard cap so no one requests 10,000 rows
  const safePage = Math.max(page, 1);
  const offset = (safePage - 1) * safeLimit;

  const client = await db.connect();
  try {
    const { rows, total } = await courtScheduleRepository.courtList(client, {
      eventDate,
      limit: safeLimit,
      offset,
    });

    const courts = rows.map(row => ({
      scheduleId: row.schedule_id,
      name: row.name,
      photo: row.photo_url,
      address: [
        row.street_address,
        row.brgy_name ? `Brgy. ${row.brgy_name}` : null,
        row.city_name,
        row.province_name,
        row.zip_code,
        row.country,
      ].filter(Boolean).join(", "),
      street: row.street_address,
      barangay: row.brgy_name ? `Brgy. ${row.brgy_name}` : null,
      city: row.city_name,
      dateDisplay: row.date_display,
      timeDisplay: row.time_display,
      price: Number(row.price_per_head),
      maxPlayers: row.max_players,
      slotsRemaining: row.slots_remaining,
      status: row.slots_remaining <= 0 ? "full" : "available",
      myBookingStatus: row.my_booking_status,
      confirmedCount: Number(row.confirmed_count),
      confirmedPlayers: row.confirmed_names || [],
      pendingCount: Number(row.pending_count),
      waitlistCount: Number(row.waitlist_count),
    }));

    return {
      courts,
      pagination: {
        page: safePage,
        limit: safeLimit,
        total,
        totalPages: Math.max(Math.ceil(total / safeLimit), 1),
      },
    };
  } finally {
    client.release(); // the original never released the connection — this leaks a pool connection on every call
  }
};