const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const sessionController = require("../controllers/sessionController");

const router = express.Router();

router.use(protect);

router.get(
    "/active",
    authorize("student"),
    sessionController.active
);

router.post(
    "/verify-qr",
    authorize("student"),
    sessionController.verifyQr
);

router.post(
    "/",
    authorize("teacher"),
    sessionController.create
);

router.get(
    "/mine",
    authorize("teacher"),
    sessionController.mine
);

router.get(
    "/:id/qr",
    authorize("teacher"),
    sessionController.qr
);

router.patch(
    "/:id/close",
    authorize("teacher"),
    sessionController.close
);

module.exports = router;