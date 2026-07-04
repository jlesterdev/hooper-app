const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db/db.js");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());
app.use(cors());
app.use(express.static("public"));

app.use("/api/auth", authRoutes);

// default route
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/login/login.html");
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port " + process.env.PORT);
});