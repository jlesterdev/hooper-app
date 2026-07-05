const express = require("express");
const cors = require("cors");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
require("dotenv").config();

const db = require("./db/db.js");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes idle → expired

app.use(express.json());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true
}));

app.use(session({
  store: new pgSession({
    pool: db, // adjust once we confirm what db.js exports
    tableName: "session"
  }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: false, // set true once served over HTTPS
    maxAge: IDLE_TIMEOUT_MS
  }
}));

app.use(express.static("public"));

app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);

// default route
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/login/login.html");
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port " + process.env.APP_URL);
});