// Lookups — all take the transaction's client so they run inside the same transaction
exports.getRegionByCode = (client, regionCode) =>
    client.query(
        `SELECT region_code, region_name FROM address_region WHERE region_code = $1`,
        [regionCode]
    );

exports.getProvinceByCode = (client, provinceCode) =>
    client.query(
        `SELECT province_code, province_name FROM address_province WHERE province_code = $1`,
        [provinceCode]
    );

exports.getCityByCode = (client, cityCode) =>
    client.query(
        `SELECT city_code, city_name FROM address_city WHERE city_code = $1`,
        [cityCode]
    );

exports.getBarangayByCode = (client, barangayCode) =>
    client.query(
        `SELECT brgy_code, brgy_name FROM address_barangay WHERE brgy_code = $1`,
        [barangayCode]
    );

// Inserts
exports.insertAddress = async (client, data) => {
    const {
        streetAddress, regionCode, provinceCode, cityCode, barangayCode,
        regionName, provinceName, cityName, barangayName, zipCode, country, mapLink
    } = data;
    const result = await client.query(
        `INSERT INTO address
            (street_address, region_code, province_code, city_code, barangay_code, zip_code, country, map_link)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [streetAddress, regionCode, provinceCode, cityCode, barangayCode, zipCode, country, mapLink]
    );
    return result.rows[0].id;
};

exports.insertCourt = async (client, data) => {
    const { name, addressId, photoUrl } = data;
    const result = await client.query(
        `INSERT INTO court (name, address_id, photo_url)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [name, addressId, photoUrl]
    );
    return result.rows[0].id;
};

exports.insertCourtSchedule = async (client, data) => {
    const {
        courtId, organizerId, eventDate, startTime, endTime,
        pricePerHead, maxPlayers, slotsRemaining
    } = data;
    const result = await client.query(
        `INSERT INTO court_schedule
            (court_id, organizer_id, event_date, start_time, end_time,
             price_per_head, max_players, slots_remaining, event_status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, court_id, event_date, start_time, end_time,
                   price_per_head, max_players, slots_remaining, event_status`,
        [courtId, organizerId, eventDate, startTime, endTime,
         pricePerHead, maxPlayers, slotsRemaining, 1] // 1 = open/active — confirm this matches your status codes
    );
    return result.rows[0];
};

// ── Backfill inserts — used when a lookup returns 0 rows, to cache
//    the external PH address dataset into our own DB for future lookups ──
exports.insertRegion = (client, { regionCode, regionName }) =>
    client.query(
        `INSERT INTO address_region (region_code, region_name)
         VALUES ($1, $2)
         ON CONFLICT (region_code) DO NOTHING`,
        [regionCode, regionName]
    );

exports.insertProvince = (client, { provinceCode, provinceName, regionCode }) =>
    client.query(
        `INSERT INTO address_province (province_code, province_name, region_code)
         VALUES ($1, $2, $3)
         ON CONFLICT (province_code) DO NOTHING`,
        [provinceCode, provinceName, regionCode]
    );

exports.insertCity = (client, { cityCode, cityName, provinceCode }) =>
    client.query(
        `INSERT INTO address_city (city_code, city_name, province_code)
         VALUES ($1, $2, $3)
         ON CONFLICT (city_code) DO NOTHING`,
        [cityCode, cityName, provinceCode]
    );

exports.insertBarangay = (client, { brgyCode, brgyName, cityCode }) =>
    client.query(
        `INSERT INTO address_barangay (brgy_code, brgy_name, city_code)
         VALUES ($1, $2, $3)
         ON CONFLICT (brgy_code) DO NOTHING`,
        [brgyCode, brgyName, cityCode]
    );