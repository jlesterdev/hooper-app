// ─────────────────────────────────────────────────────────────
// Court schedules owned by this organizer
// ─────────────────────────────────────────────────────────────

exports.listCourtSchedules = (client, organizerId) =>
    client.query(
        `SELECT
            cs.id AS court_schedule_id,
            c.id AS court_id,
            c.name AS court_name,
            cs.event_date,
            cs.start_time,
            cs.end_time
         FROM court c
         LEFT JOIN court_schedule cs
                ON c.id = cs.court_id
         LEFT JOIN "user" u
                ON cs.organizer_id = u.id
               AND u.user_type = 1
         WHERE cs.organizer_id = $1
         ORDER BY cs.event_date,
                  cs.start_time`,
        [organizerId]
    );

// ─────────────────────────────────────────────────────────────
// Verify organizer owns the game
// ─────────────────────────────────────────────────────────────

exports.findGameOwnedByOrganizer = (client, courtScheduleId, organizerId) =>
    client.query(
        `SELECT
            cs.id,
            cs.event_date,
            cs.start_time,
            cs.end_time,
            c.name AS court_name
         FROM court_schedule cs
         INNER JOIN court c
                 ON c.id = cs.court_id
         WHERE cs.id = $1
           AND cs.organizer_id = $2`,
        [courtScheduleId, organizerId]
    );

// ─────────────────────────────────────────────────────────────
// Stat sheet
// Returns existing player stats if available.
// Otherwise defaults to zero.
// ─────────────────────────────────────────────────────────────

exports.getStatSheetData = (client, courtScheduleId) =>
    client.query(
        `SELECT
            c.name AS court_name,
            a.street_address,
            ab.brgy_name,
            ac.city_name,

            cs.event_date,
            cs.start_time,
            cs.end_time,

            u.id AS player_id,
            u.last_name,
            u.first_name,
            u.middle_name,

            COALESCE(ps.points,0) AS points,
            COALESCE(ps.rebound_offensive,0) AS rebound_offensive,
            COALESCE(ps.rebound_defensive,0) AS rebound_defensive,
            COALESCE(ps.assist,0) AS assist,
            COALESCE(ps.steal,0) AS steal,
            COALESCE(ps.block,0) AS block,
            COALESCE(ps.turnover,0) AS turnover

         FROM court_schedule cs

         INNER JOIN court c
                 ON c.id = cs.court_id

         LEFT JOIN address a
                ON c.address_id = a.id

         LEFT JOIN address_city ac
                ON a.city_code = ac.city_code

         LEFT JOIN address_barangay ab
                ON a.barangay_code = ab.brgy_code

         INNER JOIN booking b
                 ON b.court_schedule_id = cs.id
                AND b.status = 'confirmed'

         INNER JOIN "user" u
                 ON u.id = b.user_id
                AND u.user_type = 2

         LEFT JOIN player_stat ps
                ON ps.player_id = u.id
               AND ps.court_schedule_id = cs.id

         WHERE cs.id = $1

         ORDER BY u.last_name,
                  u.first_name`,
        [courtScheduleId]
    );

// ─────────────────────────────────────────────────────────────
// Confirm player belongs to this game
// ─────────────────────────────────────────────────────────────

exports.isConfirmedPlayer = (client, courtScheduleId, playerId) =>
    client.query(
        `SELECT 1
         FROM booking
         WHERE court_schedule_id = $1
           AND user_id = $2
           AND status = 'confirmed'
         LIMIT 1`,
        [courtScheduleId, playerId]
    );

// ─────────────────────────────────────────────────────────────
// Insert or Update
// One record per player per game.
// ─────────────────────────────────────────────────────────────

exports.insertPlayerStat = (client, data) => {

    const {
        courtScheduleId,
        playerId,
        points,
        reboundOffensive,
        reboundDefensive,
        assist,
        steal,
        block,
        turnover,
        recordedBy
    } = data;

    return client.query(
        `INSERT INTO player_stat
        (
            player_id,
            court_schedule_id,
            points,
            rebound_offensive,
            rebound_defensive,
            assist,
            steal,
            block,
            turnover,
            recorded_by,
            created_at
        )
        VALUES
        (
            $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW()
        )

        ON CONFLICT (court_schedule_id, player_id)

        DO UPDATE SET
            points = EXCLUDED.points,
            rebound_offensive = EXCLUDED.rebound_offensive,
            rebound_defensive = EXCLUDED.rebound_defensive,
            assist = EXCLUDED.assist,
            steal = EXCLUDED.steal,
            block = EXCLUDED.block,
            turnover = EXCLUDED.turnover,
            recorded_by = EXCLUDED.recorded_by

        RETURNING *`,
        [
            playerId,
            courtScheduleId,
            points,
            reboundOffensive,
            reboundDefensive,
            assist,
            steal,
            block,
            turnover,
            recordedBy
        ]
    );
};