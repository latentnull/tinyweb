const express = require("express");
const path = require("path");

const urlRoutes = require("./routes/url");
const toolsRoutes = require("./routes/tools");

const app = express();

app.use(express.json({ limit: "512kb" }));

app.use(express.static(path.join(__dirname, "../public")));

app.use("/api", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, toolsRoutes);

app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

// API routes
app.use("/", urlRoutes);

module.exports = app;