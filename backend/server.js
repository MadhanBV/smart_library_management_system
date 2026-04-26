const express = require("express");
const cors = require("cors");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [];

app.use(
  cors({
    origin: corsOrigins.length > 0 ? corsOrigins : true,
  })
);
app.use(express.json());

// Generate seats for smart library
function generateSeats() {
  const seats = [];
  const floors = ["ground", "first"];
  const types = ["charging", "non-charging"];
  let seatCounter = 1;

  floors.forEach((floor) => {
    types.forEach((type) => {
      // 8 seats per floor per type
      for (let i = 0; i < 8; i++) {
        const floorPrefix = floor === "ground" ? "G" : "F";
        const typePrefix = type === "charging" ? "C" : "NC";
        seats.push({
          seatId: `${floorPrefix}${typePrefix}${String(seatCounter).padStart(3, "0")}`,
          type: type,
          floor: floor,
          status: "available",
          reservedBy: null,
          occupiedBy: null,
          occupiedAt: null,
          expiryTime: null,
        });
        seatCounter++;
      }
    });
  });

  return seats;
}

let seats = generateSeats();
let users = [];
let loginSessions = {}; // Store login sessions

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function getSeatByStudentId(rollNumber) {
  return seats.find((seat) => seat.reservedBy === rollNumber || seat.occupiedBy === rollNumber);
}


function seatSnapshot(seat) {
  return {
    seatId: seat.seatId,
    type: seat.type,
    floor: seat.floor,
    status: seat.status,
    reservedBy: seat.reservedBy,
    occupiedBy: seat.occupiedBy,
    occupiedAt: seat.occupiedAt,
    expiryTime: seat.expiryTime,
  };
}

function releaseExpiredSeats() {
  const now = Date.now();

  seats = seats.map((seat) => {
    if (seat.status === "reserved" && seat.expiryTime && seat.expiryTime < now) {
      return {
        ...seat,
        status: "available",
        reservedBy: null,
        expiryTime: null,
      };
    }

    return seat;
  });

  users = users.filter((user) => {
    const activeSeat = seats.find((seat) => seat.seatId === user.seatId);
    return Boolean(activeSeat && (activeSeat.reservedBy === user.rollNumber || activeSeat.occupiedBy === user.rollNumber) && activeSeat.status !== "available");
  });
}

setInterval(releaseExpiredSeats, 30000);

// ==================== Authentication Endpoints ====================

app.post("/api/login", (req, res) => {
  const rollNumber = String(req.body.rollNumber || "").trim();
  const password = String(req.body.password || "").trim();

  if (!rollNumber || !password) {
    return res.status(400).json({ 
      success: false, 
      message: "Roll number and password are required." 
    });
  }

  // Simple authentication (for demo - in production use proper auth)
  if (rollNumber.length < 2 || password.length < 4) {
    return res.status(400).json({ 
      success: false, 
      message: "Invalid roll number or password format." 
    });
  }

  const sessionId = Math.random().toString(36).substring(2, 15);
  loginSessions[sessionId] = {
    rollNumber,
    loginTime: Date.now(),
    expiryTime: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
  };

  return res.json({
    success: true,
    message: "Login successful",
    sessionId,
    rollNumber,
  });
});

app.post("/api/logout", (req, res) => {
  const sessionId = req.body.sessionId;

  if (sessionId && loginSessions[sessionId]) {
    delete loginSessions[sessionId];
  }

  return res.json({
    success: true,
    message: "Logout successful",
  });
});

app.post("/api/verify-session", (req, res) => {
  const sessionId = req.body.sessionId;

  if (!sessionId || !loginSessions[sessionId]) {
    return res.status(401).json({ 
      success: false, 
      message: "Invalid or expired session." 
    });
  }

  const session = loginSessions[sessionId];
  if (session.expiryTime < Date.now()) {
    delete loginSessions[sessionId];
    return res.status(401).json({ 
      success: false, 
      message: "Session expired." 
    });
  }

  return res.json({
    success: true,
    rollNumber: session.rollNumber,
  });
});

app.post("/api/get-student-info", (req, res) => {
  const sessionId = req.body.sessionId;
  const rollNumber = req.body.rollNumber;

  if (!sessionId || !loginSessions[sessionId]) {
    return res.status(401).json({ 
      success: false, 
      message: "Invalid session." 
    });
  }

  const user = users.find((u) => u.rollNumber === rollNumber);

  if (!user) {
    return res.json({
      success: true,
      student: null,
    });
  }

  return res.json({
    success: true,
    student: {
      name: user.name,
      rollNumber: user.rollNumber,
      seatId: user.seatId,
      status: user.status,
      occupiedAt: user.occupiedAt,
    },
  });
});

// ==================== Seat Management Endpoints ====================

app.post("/api/allocate-seat", (req, res) => {
  releaseExpiredSeats();

  const name = String(req.body.name || "").trim();
  const rollNumber = String(req.body.rollNumber || "").trim();
  const seatType = normalize(req.body.seatType);
  const floor = normalize(req.body.floor);
  const sessionId = req.body.sessionId;

  // Verify session
  if (!sessionId || !loginSessions[sessionId]) {
    return res.status(401).json({ 
      success: false, 
      message: "Invalid session. Please login first." 
    });
  }

  if (!name || !rollNumber || !seatType || !floor) {
    return res.status(400).json({ 
      success: false, 
      message: "Name, roll number, seat type, and floor are required." 
    });
  }

  if (seatType !== "charging" && seatType !== "non-charging") {
    return res.status(400).json({ 
      success: false, 
      message: "Seat type must be 'charging' or 'non-charging'." 
    });
  }

  if (floor !== "ground" && floor !== "first") {
    return res.status(400).json({ 
      success: false, 
      message: "Floor must be 'ground' or 'first'." 
    });
  }

  const existingSeat = getSeatByStudentId(rollNumber);
  if (existingSeat && existingSeat.status !== "available") {
    return res.json({ 
      success: true, 
      message: "Seat already allocated.",
      seat: seatSnapshot(existingSeat) 
    });
  }

  const availableSeats = seats.filter(
    (item) =>
      item.status === "available" &&
      normalize(item.type) === seatType &&
      normalize(item.floor) === floor
  );

  if (availableSeats.length === 0) {
    return res.status(404).json({ 
      success: false, 
      message: "No matching seats available. Please try another option." 
    });
  }

  // Random seat allocation
  const randomSeat = availableSeats[Math.floor(Math.random() * availableSeats.length)];

  randomSeat.status = "reserved";
  randomSeat.reservedBy = rollNumber;
  randomSeat.expiryTime = Date.now() + 2 * 60 * 1000; // 2 minutes to confirm

  users = users.filter((user) => user.rollNumber !== rollNumber);
  users.push({ 
    name, 
    rollNumber, 
    seatId: randomSeat.seatId, 
    status: "reserved",
    occupiedAt: null,
  });

  return res.json({ 
    success: true, 
    message: "Seat allocated successfully. Please confirm within 2 minutes.",
    seat: seatSnapshot(randomSeat) 
  });
});

app.post("/api/confirm-seat", (req, res) => {
  releaseExpiredSeats();

  const rollNumber = String(req.body.rollNumber || "").trim();
  const sessionId = req.body.sessionId;

  // Verify session
  if (!sessionId || !loginSessions[sessionId]) {
    return res.status(401).json({ 
      success: false, 
      message: "Invalid session." 
    });
  }

  if (!rollNumber) {
    return res.status(400).json({ 
      success: false, 
      message: "Roll number is required." 
    });
  }

  const seat = getSeatByStudentId(rollNumber);

  if (!seat) {
    return res.status(404).json({ 
      success: false, 
      message: "No reserved seat found. Please allocate a seat first." 
    });
  }

  if (seat.status !== "reserved") {
    return res.status(400).json({ 
      success: false, 
      message: "Only reserved seats can be confirmed." 
    });
  }

  seat.status = "occupied";
  seat.occupiedBy = rollNumber;
  seat.occupiedAt = Date.now();
  seat.expiryTime = null;

  users = users.map((user) =>
    user.rollNumber === rollNumber
      ? { ...user, status: "occupied", occupiedAt: Date.now() }
      : user
  );

  return res.json({ 
    success: true, 
    message: "Welcome! Your seat has been confirmed.",
    seat: seatSnapshot(seat) 
  });
});

app.get("/api/dashboard", (req, res) => {
  releaseExpiredSeats();

  const totalSeats = seats.length;
  const availableCount = seats.filter((seat) => seat.status === "available").length;
  const reservedCount = seats.filter((seat) => seat.status === "reserved").length;
  const occupiedCount = seats.filter((seat) => seat.status === "occupied").length;

  // Group seats by floor and type for better visualization
  const groundChargingSeats = seats.filter((s) => s.floor === "ground" && s.type === "charging");
  const groundNonChargingSeats = seats.filter((s) => s.floor === "ground" && s.type === "non-charging");
  const firstChargingSeats = seats.filter((s) => s.floor === "first" && s.type === "charging");
  const firstNonChargingSeats = seats.filter((s) => s.floor === "first" && s.type === "non-charging");

  return res.json({
    success: true,
    summary: {
      totalSeats,
      availableCount,
      reservedCount,
      occupiedCount,
    },
    seats: seats.map(seatSnapshot),
    seatsGrouped: {
      groundCharging: groundChargingSeats.map(seatSnapshot),
      groundNonCharging: groundNonChargingSeats.map(seatSnapshot),
      firstCharging: firstChargingSeats.map(seatSnapshot),
      firstNonCharging: firstNonChargingSeats.map(seatSnapshot),
    },
  });
});

app.post("/api/exit", (req, res) => {
  releaseExpiredSeats();

  const rollNumber = String(req.body.rollNumber || "").trim();
  const sessionId = req.body.sessionId;

  // Verify session
  if (!sessionId || !loginSessions[sessionId]) {
    return res.status(401).json({ 
      success: false, 
      message: "Invalid session." 
    });
  }

  if (!rollNumber) {
    return res.status(400).json({ 
      success: false, 
      message: "Roll number is required." 
    });
  }

  const seat = getSeatByStudentId(rollNumber);

  if (!seat) {
    return res.status(404).json({ 
      success: false, 
      message: "No active seat found for your roll number." 
    });
  }

  seat.status = "available";
  seat.reservedBy = null;
  seat.occupiedBy = null;
  seat.occupiedAt = null;
  seat.expiryTime = null;

  users = users.filter((user) => user.rollNumber !== rollNumber);

  return res.json({ 
    success: true, 
    message: "Thank you! Your seat has been released. See you next time.",
    seat: seatSnapshot(seat) 
  });
});

// ==================== Health Check ====================

app.get("/api/health", (req, res) => {
  return res.json({ 
    success: true, 
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// ==================== Start Server ====================

app.listen(PORT, () => {
  console.log(`\n🎓 Smart Library Seat Visibility System`);
  console.log(`Backend running on port ${PORT}\n`);
});