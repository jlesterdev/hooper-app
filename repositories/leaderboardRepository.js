exports.listTopPlayersSince = (client, sinceDate) =>
    client.query(
        `SELECT
            ps.player_id AS player_id,
            u.first_name,
            u.last_name,
            ROUND(AVG(ps.points), 1) AS avg_points,
            ROUND(AVG(ps.rebound_offensive + ps.rebound_defensive), 1) AS avg_rebounds,
            ROUND(AVG(ps.assist), 1) AS avg_assists,
            ROUND(AVG(ps.steal), 1) AS avg_steals,
            ROUND(AVG(ps.block), 1) AS avg_blocks,
            COUNT(DISTINCT ps.court_schedule_id) AS games_played
        FROM player_stat ps
        INNER JOIN "user" u ON ps.player_id = u.id
        INNER JOIN court_schedule cs ON cs.id = ps.court_schedule_id
        INNER JOIN booking b ON b.court_schedule_id = cs.id
        WHERE b.status = 'confirmed'
            AND cs.event_date >= $1
        GROUP BY
            ps.player_id,
            u.first_name,
            u.last_name
        ORDER BY 
            avg_points DESC,
            avg_rebounds DESC,
            avg_assists DESC,
            avg_steals DESC,
            avg_blocks DESC
        LIMIT 10`,
        [sinceDate]
    );