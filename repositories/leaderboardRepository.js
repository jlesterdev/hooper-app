// Averages each stat across a player's recorded games since `sinceDate`,
// ranked by average points. Only confirmed bookings count, since those are
// the only ones organizers record stats against.
exports.listTopPlayersSince = (client, sinceDate) =>
    client.query(
        `SELECT
            u.id AS user_id,
            u.first_name,
            u.last_name,
            u.user_name,
            u.photo_url,
            ROUND(AVG(ps.points), 1)                                AS avg_points,
            ROUND(AVG(ps.rebound_offensive + ps.rebound_defensive), 1) AS avg_rebounds,
            ROUND(AVG(ps.assist), 1)                                AS avg_assists,
            ROUND(AVG(ps.steal), 1)                                 AS avg_steals,
            ROUND(AVG(ps.block), 1)                                 AS avg_blocks,
            count(*)                                                AS games_played
         FROM "player_stat" ps
         JOIN "booking" b ON b.id = ps.booking_id
         JOIN "court_schedule" cs ON cs.id = b.court_schedule_id
         JOIN "user" u ON u.id = b.user_id
         WHERE cs.event_date >= $1
           AND b.status = 'confirmed'
         GROUP BY u.id, u.first_name, u.last_name, u.user_name, u.photo_url
         ORDER BY avg_points DESC, avg_rebounds DESC
         LIMIT 10`,
        [sinceDate]
    );