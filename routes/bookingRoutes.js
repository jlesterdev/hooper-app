const express = require("express");
const router = express.Router();
const bookingController = require("../controller/bookingController");
const requireAuth = require("../middleware/requireAuth");
const requireOrganizer = require("../middleware/requireOrganizer");

router.post("/", requireAuth, bookingController.createBooking);
router.get("/mine", requireAuth, bookingController.getMyBookings);
router.post("/:id/payment", requireAuth, bookingController.submitPayment);
router.get("/pending", requireAuth, requireOrganizer, bookingController.listPendingPayments);
router.post("/:id/verify", requireAuth, requireOrganizer, bookingController.verifyPayment);
router.post("/:id/reject", requireAuth, requireOrganizer, bookingController.rejectPayment);

module.exports = router;
