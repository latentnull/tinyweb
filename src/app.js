const express = require("express");
const path = require("path");

const urlRoutes = require("./routes/url");

const app = express();

app.use(express.json());

app.use(express.static(path.join(__dirname, "../public")));

app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

// API routes
app.use("/", urlRoutes);

module.exports = app;