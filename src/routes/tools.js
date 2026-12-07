const express = require("express");
const {
    currentUser,
    login,
    logout,
    register
} = require("../controllers/authController");
const {
    completeFileUpload,
    createPaste,
    deleteShare,
    downloadSharedFile,
    getClipboardByCode,
    getPublicShare,
    handleFileUpload,
    listShares
} = require("../controllers/shareController");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/auth/me", currentUser);
router.post("/auth/logout", logout);

router.get("/shares", requireAuth, listShares);
router.post("/shares/paste", createPaste);
router.post("/uploads", handleFileUpload);
router.post("/shares/complete-upload", completeFileUpload);
router.get("/clipboard/:code", getClipboardByCode);
router.get("/shares/:token/download", downloadSharedFile);
router.get("/shares/:token", getPublicShare);
router.delete("/shares/:id", requireAuth, deleteShare);

module.exports = router;
