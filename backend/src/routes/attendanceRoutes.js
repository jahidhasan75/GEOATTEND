const express = require("express");

const { protect, authorize } =
    require("../middleware/authMiddleware");

const attendanceController =
    require("../controllers/attendanceController");

const router = express.Router();

router.use(protect);

// Student marks attendance with the session QR token
router.post(
    "/mark",
    authorize("student"),
    attendanceController.mark
);

// Student views only their own history
router.get(
    "/history",
    authorize("student"),
    attendanceController.myHistory
);

// Teacher views present students in their own session
router.get(
    "/sessions/:sessionId",
    authorize("teacher"),
    attendanceController.sessionList
);

module.exports = router;