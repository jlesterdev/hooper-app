const express = require("express");
const router = express.Router();
const leaderboardController = require("../controller/leaderboardController");

router.get("/top-players", leaderboardController.getTopPlayers);

module.exports = router;