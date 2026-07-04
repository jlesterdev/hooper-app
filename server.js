const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db/db.js");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");

const app = express();

app.use(express.json());
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.static("public"));

app.use("/api/auth", authRoutes);
app.use("/api/bookings", bookingRoutes);
// default route
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/login/login.html");
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port " + "http://localhost:" + process.env.PORT);
});