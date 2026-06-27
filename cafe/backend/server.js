require("dotenv").config();
const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Secret key for JWT
const SECRET_KEY = "mysecretkey";
const REFRESH_SECRET_KEY = "myrefreshsecretkey"; // extra key for refresh tokens

// Middleware: Check if JWT token is valid
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.status(401).json({ message: "Access denied" });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid token" });
    req.user = user;
    next();
  });
}

// Database connection and startup configuration is handled at the bottom of the file

// User Schema
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
});
const User = mongoose.model("User", userSchema);

// Event Reservation Schema
const eventSchema = new mongoose.Schema({
  name: String,
  email: String,
  eventID: String, // event1, event2, event3
  createdAt: { type: Date, default: Date.now }
});
const EventReservation = mongoose.model("EventReservation", eventSchema);

// Newsletter Schema
const newsletterSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  date: { type: Date, default: Date.now }
});
const Newsletter = mongoose.model("Newsletter", newsletterSchema);

// ====== AUTH APIs ======

// Register API
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, confirm_password } = req.body;

    if (!name || !email || !password || !confirm_password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password !== confirm_password) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword });

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Login API (with refresh token)
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: "Invalid password" });

    // Access token (short expiry)
    const token = jwt.sign({ email: user.email }, SECRET_KEY, { expiresIn: "2h" });

    // Refresh token (long expiry)
    const refreshToken = jwt.sign({ email: user.email }, REFRESH_SECRET_KEY, { expiresIn: "7d" });

    res.json({ token, refreshToken });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Refresh Token API
app.post("/api/auth/refresh", (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(401).json({ message: "Refresh token required" });

  jwt.verify(refreshToken, REFRESH_SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ message: "Invalid refresh token" });

    const newToken = jwt.sign({ email: user.email }, SECRET_KEY, { expiresIn: "1h" });
    res.json({ token: newToken });
  });
});

// Get logged-in user info + reservations
const getUserInfo = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.user.email });
    if (!user) return res.status(404).json({ message: "User not found" });

    const reservations = await EventReservation.find({ email: user.email });

    res.json({
      name: user.name,
      email: user.email,
      reservations: reservations
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

app.get("/api/auth/user", authenticateToken, getUserInfo);
app.get("/api/auth/me", authenticateToken, getUserInfo);

// ====== EVENT APIs ======
app.post("/api/events/reserve", authenticateToken, async (req, res) => {
  try {
    const { name, email, eventID } = req.body;

    if (!name || !email || !eventID) {
      return res.status(400).json({ message: "Name, Email, and EventID are required" });
    }

    await EventReservation.create({ name, email, eventID });

    res.status(201).json({ message: "Reservation successful!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ====== NEWSLETTER API ======
app.post("/api/newsletter", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    await Newsletter.create({ email });
    res.json({ message: "Subscribed successfully!" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Email already subscribed" });
    }
    console.error(err);
    res.status(500).json({ message: "Error subscribing" });
  }
});

// Menu Item Schema
const menuItemSchema = new mongoose.Schema({
  name: String,
  price: Number,
  category: String, // Beverages, Light Bites, Healthy Reads, Sweet Ending, Bonus Chapter, Extras
  emoji: String, //Emoji for display
  image: String // optional
});

const MenuItem = mongoose.model("MenuItem", menuItemSchema);

// API to get menu items
app.get("/api/menu", async (req, res) => {
  try {
    const items = await MenuItem.find();

    res.json(items); // Send all items directly, client will group by category
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// ====== SEED DATABASE ======
async function seedDatabase() {
  try {
    const count = await MenuItem.countDocuments();
    if (count === 0) {
      console.log("Seeding database from menu.json...");
      const menuDataPath = path.join(__dirname, 'menu.json');
      if (fs.existsSync(menuDataPath)) {
        const rawData = fs.readFileSync(menuDataPath, 'utf-8');
        const chapters = JSON.parse(rawData);
        const itemsToInsert = [];

        chapters.forEach(chapter => {
          let categoryName = "";
          let emoji = "";

          // Extract emoji and name, e.g., "☕ Chapter 1: Beverages" or "✨ Additional (Extras)"
          const match = chapter.chapter.match(/^(\S+)\s+(?:Chapter \d+:\s+)?(.+)$/);
          if (match) {
            emoji = match[1];
            categoryName = match[2].trim();
          } else {
            categoryName = chapter.chapter;
          }

          // Map "Additional (Extras)" to "Extras" to match frontend expectations
          if (categoryName.includes("Additional") || categoryName.includes("Extras")) {
            categoryName = "Extras";
          }

          chapter.items.forEach(item => {
            itemsToInsert.push({
              name: item.name,
              price: item.price,
              category: categoryName,
              emoji: emoji,
              image: chapter.image
            });
          });
        });

        if (itemsToInsert.length > 0) {
          await MenuItem.insertMany(itemsToInsert);
          console.log(`Successfully seeded ${itemsToInsert.length} menu items.`);
        }
      } else {
        console.error("menu.json not found, skipping seeding.");
      }
    } else {
      console.log("Database already has menu items.");
    }
  } catch (err) {
    console.error("Error seeding database:", err);
  }
}

// ====== SERVE STATIC FRONTEND ======
app.use("/frontend/assests", express.static(path.join(__dirname, "../frontend/assests")));
app.use("/assests", express.static(path.join(__dirname, "../frontend/assests")));
app.use("/output.css", express.static(path.join(__dirname, "../frontend/output.css")));
app.use("/", express.static(path.join(__dirname, "../frontend/html")));

// ====== CONNECT & START ======
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/cafeDB";
const PORT = process.env.PORT || 5000;

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log("MongoDB connected");
    await seedDatabase();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error("MongoDB connection error:", err);
  });