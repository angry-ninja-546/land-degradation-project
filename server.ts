import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("landguard.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    location TEXT,
    status TEXT,
    impact_score INTEGER,
    image_url TEXT
  );

  CREATE TABLE IF NOT EXISTS case_studies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    before_image TEXT,
    after_image TEXT,
    description TEXT,
    results TEXT
  );

  CREATE TABLE IF NOT EXISTS volunteers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    interest TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT,
    photo_url TEXT,
    description TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed data if empty
const projectCount = db.prepare("SELECT COUNT(*) as count FROM projects").get() as { count: number };
if (projectCount.count === 0) {
  db.prepare("INSERT INTO projects (title, description, location, status, impact_score, image_url) VALUES (?, ?, ?, ?, ?, ?)").run(
    "Amazon Reforestation", "Restoring 500 hectares of tropical rainforest.", "Brazil", "In Progress", 85, "https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?auto=format&fit=crop&w=800&q=80"
  );
  db.prepare("INSERT INTO projects (title, description, location, status, impact_score, image_url) VALUES (?, ?, ?, ?, ?, ?)").run(
    "Sahara Green Wall", "Combatting desertification in the Sahel region.", "Africa", "Active", 92, "https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=800&q=80"
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/projects", (req, res) => {
    const projects = db.prepare("SELECT * FROM projects").all();
    res.json(projects);
  });

  app.post("/api/projects", (req, res) => {
    const { title, description, location, status, impact_score, image_url } = req.body;
    const result = db.prepare("INSERT INTO projects (title, description, location, status, impact_score, image_url) VALUES (?, ?, ?, ?, ?, ?)").run(
      title, description, location, status, impact_score, image_url
    );
    res.json({ id: result.lastInsertRowid });
  });

  app.get("/api/case-studies", (req, res) => {
    const studies = db.prepare("SELECT * FROM case_studies").all();
    res.json(studies);
  });

  app.get("/api/reports", (req, res) => {
    const reports = db.prepare("SELECT * FROM reports").all();
    res.json(reports);
  });

  app.get("/api/stats", (req, res) => {
    res.json({
      degradedLand: 25,
      forestLoss: 12,
      erosionRate: 30,
      restoredArea: 150000
    });
  });

  app.post("/api/volunteers", (req, res) => {
    const { name, email, interest } = req.body;
    db.prepare("INSERT INTO volunteers (name, email, interest) VALUES (?, ?, ?)").run(name, email, interest);
    res.json({ success: true });
  });

  app.post("/api/reports", (req, res) => {
    const { name, email, photo_url, description } = req.body;
    db.prepare("INSERT INTO reports (name, email, photo_url, description) VALUES (?, ?, ?, ?)").run(
      name, email, photo_url, description
    );
    res.json({ success: true });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
