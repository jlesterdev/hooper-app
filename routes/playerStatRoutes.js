const express = require("express");
const router = express.Router();
const playerStatController = require("../controller/playerStatController");
const auth = require("../middleware/requireAuth");

router.get("/games", auth, playerStatController.listGamesForStats);
router.get("/game/:id", auth, playerStatController.getGameStatSheet);
router.post("/game/:id/player", auth, playerStatController.savePlayerStat);
router.post("/game/:id/save-all", auth, playerStatController.saveAllPlayerStats);

module.exports = router;