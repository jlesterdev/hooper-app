const express = require("express");
const cors = require("cors");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
require("dotenv").config();

const db = require("./db/db.js");
const authRoute = require("./routes/authRoutes");
const bookingRoute = require("./routes/bookingRoutes");
const profileRoute = require("./routes/profileRoutes");
const courtScheduleRoute = require("./routes/courtScheduleRoute.js");
const reportRoutes = require("./routes/reportRoutes");
const playerStatRoute = require("./routes/playerStatRoutes");
const leaderboardRoute =  require("./routes/leaderboardRoute");

const app = express();

const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

app.use(express.json({ limit: "10mb" })); // court photos are uploaded as base64 data URLs
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));

app.use(session({
  store: new pgSession({
    pool: db,
    tableName: "session"
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: IDLE_TIMEOUT_MS
  }
}));

app.use(express.static("public"));

app.use("/api/auth", authRoute);
app.use("/api/bookings", bookingRoute);
app.use("/api/profile", profileRoute);
app.use("/api/courts", courtScheduleRoute);
app.use("/api/reports", reportRoutes);
app.use("/api/stat", playerStatRoute);
app.use("/api/leaderboard", leaderboardRoute);

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/booking/booking.html");
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port " + process.env.APP_URL);
});