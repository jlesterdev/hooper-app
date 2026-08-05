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

exports.courtList = async (client, { eventDate, limit = 20, offset = 0 } = {}) => {
  const params = [];
  let dateFilter;

  if (eventDate) {
    params.push(eventDate); // "2026-08-05"
    dateFilter = `AND cs.event_date = $${params.length}`;
  } else {
    dateFilter = `AND cs.event_date >= CURRENT_DATE`; // sensible default: today onward
  }

  params.push(limit);
  const limitPlaceholder = `$${params.length}`;
  params.push(offset);
  const offsetPlaceholder = `$${params.length}`;

  const rowsResult = await client.query(
    `SELECT
        cs.id AS schedule_id,
        c.name,
        c.photo_url,
        to_char(cs.event_date, 'MM/DD/YYYY') AS date_display,
        to_char(cs.start_time, 'FMHH12:MI AM') || ' - ' || to_char(cs.end_time, 'FMHH12:MI AM') AS time_display,
        cs.price_per_head,
        cs.max_players,
        cs.slots_remaining,
        a.street_address,
        a.zip_code,
        a.country,
        ar.region_name,
        ap.province_name,
        ac.city_name,
        ab.brgy_name,
        COALESCE(bc.confirmed_count, 0) AS confirmed_count,
        COALESCE(bc.confirmed_names, '{}') AS confirmed_names,
        COALESCE(bc.pending_count, 0) AS pending_count,
        COALESCE(bc.waitlist_count, 0) AS waitlist_count,
        mine.status AS my_booking_status
     FROM "court_schedule" cs
     JOIN "court" c ON c.id = cs.court_id
     JOIN "address" a ON a.id = c.address_id
     LEFT JOIN "address_region" ar ON ar.region_code = a.region_code
     LEFT JOIN "address_province" ap ON ap.province_code = a.province_code
     LEFT JOIN "address_city" ac ON ac.city_code = a.city_code
     LEFT JOIN "address_barangay" ab ON ab.brgy_code = a.barangay_code
     LEFT JOIN LATERAL (
        SELECT
            count(*) FILTER (WHERE b.status = 'confirmed') AS confirmed_count,
            array_agg(u.first_name || ' ' || u.last_name) FILTER (WHERE b.status = 'confirmed') AS confirmed_names,
            count(*) FILTER (WHERE b.status IN ('pending_payment', 'awaiting_verification')) AS pending_count,
            count(*) FILTER (WHERE b.status = 'waitlisted') AS waitlist_count
        FROM "booking" b
        JOIN "user" u ON u.id = b.user_id
        WHERE b.court_schedule_id = cs.id
     ) bc ON true
     LEFT JOIN LATERAL (
        SELECT status FROM "booking"
        WHERE court_schedule_id = cs.id AND status NOT IN ('rejected', 'cancelled')
        ORDER BY created_at DESC LIMIT 1
     ) mine ON true
     WHERE cs.event_status = 1 ${dateFilter}
     ORDER BY cs.event_date ASC, cs.start_time ASC
     LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
    params
  );

  const countParams = eventDate ? [eventDate] : [];
  const countDateFilter = eventDate ? `AND cs.event_date = $1` : `AND cs.event_date >= CURRENT_DATE`;
  const countResult = await client.query(
    `SELECT count(*) FROM "court_schedule" cs WHERE cs.event_status = 1 ${countDateFilter}`,
    countParams
  );

  return {
    rows: rowsResult.rows,
    total: parseInt(countResult.rows[0].count, 10),
  };
};