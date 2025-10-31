import express from "express";
import cors from "cors";
import pg from "pg";
import bcrypt from "bcryptjs";
import Papa from "papaparse";
import * as ort from "onnxruntime-node";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
dotenv.config();

const { Pool } = pg;
const app = express();

// --- MIDDLEWARE ---
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json({ limit: "10mb" }));

// --- DATABASE CONNECTION ---
const pool = new Pool({
  user: process.env.PGUSER || "postgres",
  host: process.env.PGHOST || "localhost",
  database: process.env.PGDATABASE || "kmrl",
  password: process.env.PGPASSWORD || "Rcj@1234",
  port: parseInt(process.env.PGPORT || "5432"),
});

// ------------------- INITIAL SETUP -------------------
const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trains (
        train_id SERIAL PRIMARY KEY,
        trainset_id VARCHAR(20) NOT NULL,
        fitness_rs_days INT,
        fitness_sig_days INT,
        fitness_tel_days INT,
        job_card_status VARCHAR(50),
        branding_hours NUMERIC,
        mileage_km INT,
        cleaning_slots NUMERIC,
        stabling_score NUMERIC,
        decision VARCHAR(50),
        date DATE NOT NULL,
        UNIQUE (trainset_id, date)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        user_id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        fullname VARCHAR(100) NOT NULL
      )
    `);

    console.log("✅ Tables ready");
  } catch (err) {
    console.error("DB setup error:", err);
  }
};

initDB();

// ------------------- AUTH ROUTES -------------------
app.post("/signup", async (req, res) => {
  const { userId, password, name } = req.body;
  if (!userId || !password || !name)
    return res.status(400).json({ message: "All fields required" });

  try {
    const existingUser = await pool.query(
      "SELECT * FROM users WHERE username=$1",
      [userId]
    );
    if (existingUser.rows.length > 0)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (username, password, fullname) VALUES ($1, $2, $3)",
      [userId, hashedPassword, name]
    );

    res.json({ message: "Signup successful" });
  } catch (err) {
    console.error("Signup error:", err);
    res.status(500).json({ message: "Signup failed" });
  }
});

app.post("/login", async (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password)
    return res.status(400).json({ message: "All fields required" });

  try {
    const result = await pool.query("SELECT * FROM users WHERE username=$1", [
      userId,
    ]);
    if (result.rows.length === 0)
      return res.status(400).json({ message: "User not found" });

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Incorrect password" });

    res.json({ message: "Login successful", userId: user.username });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

app.post("/change-password", async (req, res) => {
  const { userId, newPassword } = req.body;
  if (!userId || !newPassword)
    return res
      .status(400)
      .json({ message: "User ID and new password required" });

  try {
    const result = await pool.query("SELECT * FROM users WHERE username=$1", [
      userId,
    ]);
    if (result.rows.length === 0)
      return res.status(400).json({ message: "User not found" });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await pool.query("UPDATE users SET password=$1 WHERE username=$2", [
      hashedPassword,
      userId,
    ]);

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "Failed to change password" });
  }
});

// ------------------- CSV UPLOAD -------------------
app.post("/upload-csv", async (req, res) => {
  const { csv } = req.body;
  if (!csv) return res.status(400).json({ message: "No CSV data provided" });

  try {
    const parsed = Papa.parse(csv, { header: true, skipEmptyLines: true });
    const rows = parsed.data;

    const inserted = [];
    for (const row of rows) {
      const {
        trainset_id,
        fitness_rs_days,
        fitness_sig_days,
        fitness_tel_days,
        job_card_status,
        branding_hours,
        mileage_km,
        cleaning_slots,
        stabling_score,
        date,
      } = row;

      const normalizedJobCard = (job_card_status || "").trim().toLowerCase();
      const formattedDate = date
        ? new Date(date).toISOString().split("T")[0]
        : null;

      const query = `
        INSERT INTO trains 
          (trainset_id, fitness_rs_days, fitness_sig_days, fitness_tel_days, 
           job_card_status, branding_hours, mileage_km, cleaning_slots, 
           stabling_score, date)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
        ON CONFLICT (trainset_id, date) DO UPDATE
        SET fitness_rs_days = EXCLUDED.fitness_rs_days,
            fitness_sig_days = EXCLUDED.fitness_sig_days,
            fitness_tel_days = EXCLUDED.fitness_tel_days,
            job_card_status = EXCLUDED.job_card_status,
            branding_hours = EXCLUDED.branding_hours,
            mileage_km = EXCLUDED.mileage_km,
            cleaning_slots = EXCLUDED.cleaning_slots,
            stabling_score = EXCLUDED.stabling_score
        RETURNING *;
      `;

      const result = await pool.query(query, [
        trainset_id,
        parseInt(fitness_rs_days) || 0,
        parseInt(fitness_sig_days) || 0,
        parseInt(fitness_tel_days) || 0,
        normalizedJobCard,
        parseFloat(branding_hours) || 0,
        parseInt(mileage_km) || 0,
        parseFloat(cleaning_slots) || 0,
        parseFloat(stabling_score) || 0,
        formattedDate,
      ]);

      inserted.push(result.rows[0]);
    }

    // Load ONNX model (robust path resolution)
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const modelPath = path.join(__dirname, "train_fitness_model.onnx");
    const session = await ort.InferenceSession.create(modelPath);

    const inputNames = [
      "fitness_rs_days",
      "fitness_sig_days",
      "fitness_tel_days",
      "branding_hours",
      "mileage_km",
      "cleaning_slots",
      "stabling_score",
      "job_card_status",
    ];

    const features = inserted.map((row) => [
      row.fitness_rs_days,
      row.fitness_sig_days,
      row.fitness_tel_days,
      row.branding_hours,
      row.mileage_km,
      row.cleaning_slots,
      row.stabling_score,
      row.job_card_status?.trim().toLowerCase() === "open" ? 0 : 1,
    ]);

    const inputTensor = new ort.Tensor(
      "float32",
      Float32Array.from(features.flat()),
      [features.length, inputNames.length]
    );

    const inputName = session.inputNames[0];
    const results = await session.run({ [inputName]: inputTensor });

    const predictions = results[session.outputNames[0]].data;

    const trainsWithScores = inserted.map((row, idx) => {
      let score = predictions[idx];
      const normalized = (row.job_card_status || "").trim().toLowerCase();
      if (normalized === "open") score = -Infinity;
      return { ...row, predicted_score: score };
    });

    const maintenance = trainsWithScores.filter(
      (t) => t.predicted_score === -Infinity
    );
    const eligible = trainsWithScores.filter(
      (t) => t.predicted_score !== -Infinity
    );

    eligible.sort((a, b) => b.predicted_score - a.predicted_score);

    const revenue = eligible.slice(0, 15);
    const standby = eligible.slice(15);

    const updateDecision = async (trains, decision) => {
      for (const t of trains) {
        await pool.query("UPDATE trains SET decision=$1 WHERE train_id=$2", [
          decision,
          t.train_id,
        ]);
      }
    };

    await updateDecision(revenue, "Revenue");
    await updateDecision(standby, "Standby");
    await updateDecision(maintenance, "Maintenance");

    // Provide a flat plan array (latest trains with decision & score) for frontend navigation
    const plan = [
      ...revenue.map((t) => ({
        trainset_id: t.trainset_id,
        decision: "Revenue",
        predicted_score: t.predicted_score,
        date: t.date,
      })),
      ...standby.map((t) => ({
        trainset_id: t.trainset_id,
        decision: "Standby",
        predicted_score: t.predicted_score,
        date: t.date,
      })),
      ...maintenance.map((t) => ({
        trainset_id: t.trainset_id,
        decision: "Maintenance",
        predicted_score: t.predicted_score,
        date: t.date,
      })),
    ];

    res.json({
      message: "CSV processed and trains ranked",
      summary: {
        revenue: revenue.length,
        standby: standby.length,
        maintenance: maintenance.length,
      },
      details: {
        revenue: revenue.map((t) => ({
          trainset_id: t.trainset_id,
          score: t.predicted_score,
        })),
        standby: standby.map((t) => ({
          trainset_id: t.trainset_id,
          score: t.predicted_score,
        })),
        maintenance: maintenance.map((t) => ({
          trainset_id: t.trainset_id,
          score: t.predicted_score,
        })),
      },
      plan,
    });
  } catch (err) {
    console.error("CSV upload error:", err);
    res.status(500).json({ message: "Failed to process CSV" });
  }
});

// ------------------- FETCH TRAINS -------------------
app.get("/trains", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM trains ORDER BY train_id ASC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Fetch trains error:", err);
    res.status(500).json({ message: "Failed to fetch trains" });
  }
});

// ------------------- HISTORY (LATEST RECORD PER TRAINSET) -------------------
// Returns one (latest-date) row per trainset with key fitness & mileage fields
app.get("/api/history", async (req, res) => {
  try {
    const q = `
      SELECT DISTINCT ON (trainset_id)
        trainset_id,
        decision,
        mileage_km,
        fitness_rs_days,
        fitness_sig_days,
        fitness_tel_days,
        job_card_status,
        branding_hours,
        cleaning_slots,
        stabling_score,
        date
      FROM trains
      ORDER BY trainset_id, date DESC;
    `;
    const result = await pool.query(q);
    res.json(result.rows);
  } catch (err) {
    console.error("History fetch error:", err);
    res.status(500).json({ message: "Failed to fetch history" });
  }
});

// Full time-series history for a single trainset
app.get("/api/history/:trainset_id", async (req, res) => {
  try {
    const { trainset_id } = req.params;
    const q = `
      SELECT 
        trainset_id,
        decision,
        mileage_km,
        fitness_rs_days,
        fitness_sig_days,
        fitness_tel_days,
        job_card_status,
        branding_hours,
        cleaning_slots,
        stabling_score,
        date
      FROM trains
      WHERE trainset_id = $1
      ORDER BY date DESC;
    `;
    const result = await pool.query(q, [trainset_id]);
    res.json(result.rows);
  } catch (err) {
    console.error("Single history fetch error:", err);
    res.status(500).json({ message: "Failed to fetch train history" });
  }
});

// ------------------- WHAT-IF SIMULATOR -------------------
// PUT /whatif/:trainset_id
// Scenario: Move selected train (if currently Revenue) into Maintenance.
// Then promote the highest-score Standby train (if any) into Revenue to keep fleet size.
// Returns affected trains and new category counts.
app.put("/whatif/:trainset_id", async (req, res) => {
  const { trainset_id } = req.params;
  try {
    // Get the latest date we have data for
    const latestDateResult = await pool.query(
      `SELECT MAX(date) as latest FROM trains`
    );
    const latestDate = latestDateResult.rows[0].latest;
    if (!latestDate) {
      return res.status(400).json({ message: "No trains available" });
    }

    // Fetch the target train for that date
    const targetResult = await pool.query(
      `SELECT * FROM trains WHERE trainset_id=$1 AND date=$2`,
      [trainset_id, latestDate]
    );
    if (targetResult.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "Train not found for latest date" });
    }
    const target = targetResult.rows[0];

    // Only allow simulation if currently Revenue (business rule can be adjusted)
    if ((target.decision || "").toLowerCase() !== "revenue") {
      return res.status(400).json({
        message: "What-if allowed only for Revenue trains in this scenario",
      });
    }

    // Move target to Maintenance
    await pool.query(
      `UPDATE trains SET decision='Maintenance' WHERE train_id=$1`,
      [target.train_id]
    );

    // Find standby trains for latest date ordered by stabling_score desc as proxy score
    const standbyResult = await pool.query(
      `SELECT * FROM trains WHERE date=$1 AND decision='Standby' ORDER BY stabling_score DESC NULLS LAST`,
      [latestDate]
    );

    let promoted = null;
    if (standbyResult.rows.length > 0) {
      promoted = standbyResult.rows[0];
      await pool.query(
        `UPDATE trains SET decision='Revenue' WHERE train_id=$1`,
        [promoted.train_id]
      );
    }

    // Re-fetch affected trains
    const updatedTarget = (
      await pool.query(`SELECT * FROM trains WHERE train_id=$1`, [
        target.train_id,
      ])
    ).rows[0];
    const updatedPromoted = promoted
      ? (
          await pool.query(`SELECT * FROM trains WHERE train_id=$1`, [
            promoted.train_id,
          ])
        ).rows[0]
      : null;

    // Counts after change
    const counts = await pool.query(
      `SELECT
         COUNT(*) FILTER (WHERE decision='Revenue' AND date=$1)::int AS revenue,
         COUNT(*) FILTER (WHERE decision='Standby' AND date=$1)::int AS standby,
         COUNT(*) FILTER (WHERE decision='Maintenance' AND date=$1)::int AS maintenance
       FROM trains`,
      [latestDate]
    );

    res.json({
      message: "What-if simulation applied",
      affected: {
        demoted: {
          trainset_id: updatedTarget.trainset_id,
          previous_decision: target.decision,
          new_decision: updatedTarget.decision,
        },
        promoted: updatedPromoted
          ? {
              trainset_id: updatedPromoted.trainset_id,
              previous_decision: promoted.decision,
              new_decision: updatedPromoted.decision,
            }
          : null,
      },
      counts: counts.rows[0],
    });
  } catch (err) {
    console.error("What-if error:", err);
    res.status(500).json({ message: "What-if simulation failed" });
  }
});

// ------------------- DASHBOARD DATA -------------------
app.get("/api", async (req, res) => {
  try {
    const mtbf = await pool.query(
      `SELECT AVG(mileage_km) as avg_mileage FROM trains`
    );
    const uptime = await pool.query(`
      SELECT COUNT(*) FILTER (WHERE decision='Revenue')::int AS ready,
             COUNT(*) FILTER (WHERE decision='Standby')::int AS standby,
             COUNT(*) FILTER (WHERE decision='Maintenance')::int AS maintenance
      FROM trains
    `);

    const avgMileage = Math.round(mtbf.rows[0].avg_mileage || 0);
    const readyCount = uptime.rows[0].ready;

    const keyTrends = [
      {
        label: `${avgMileage} avg mileage (km)`,
        labelKey: "Average mileage {value} km",
        params: { value: avgMileage },
        type: "positive",
      },
      {
        label: "Maintenance costs reduced vs last quarter",
        labelKey: "Maintenance costs reduced vs last quarter",
        type: "info",
      },
      {
        label: `Fleet uptime ready: ${readyCount} trains`,
        labelKey: "Fleet uptime ready: {count} trains",
        params: { count: readyCount },
        type: "positive",
      },
    ];

    const fleetStatus = [
      {
        name: "Ready",
        nameKey: "Ready",
        value: uptime.rows[0].ready,
        color: "#16a34a",
      },
      {
        name: "Standby",
        nameKey: "Standby",
        value: uptime.rows[0].standby,
        color: "#f97316",
      },
      {
        name: "Needs Maintenance",
        nameKey: "Needs Maintenance",
        value: uptime.rows[0].maintenance,
        color: "#dc2626",
      },
    ];

    const monthly = await pool.query(`
      SELECT TO_CHAR(date, 'Mon') as month, SUM(stabling_score) as cost
      FROM trains
      GROUP BY 1
      ORDER BY MIN(date)
    `);

    const monthlyMaintenance = monthly.rows.map((r) => ({
      month: r.month,
      cost: Number(r.cost),
    }));

    const sla = await pool.query(`
      SELECT TO_CHAR(date, 'Mon') as month,
             ROUND(100.0 * SUM(CASE WHEN stabling_score > 50 THEN 1 ELSE 0 END)::numeric / COUNT(*), 2) as sla
      FROM trains
      GROUP BY 1
      ORDER BY MIN(date)
    `);

    const slaCompliance = sla.rows.map((r) => ({
      month: r.month,
      sla: Number(r.sla),
    }));

    const mtbfByTrain = await pool.query(`
      SELECT trainset_id as train,
             AVG(mileage_km) as actual,
             1000 as baseline
      FROM trains
      GROUP BY trainset_id
    `);

    res.json({
      trends: keyTrends,
      fleetStatus,
      monthlyMaintenance,
      slaCompliance,
      mtbf: mtbfByTrain.rows.map((r) => ({
        train: r.train,
        actual: Number(r.actual),
        baseline: Number(r.baseline),
      })),
    });
  } catch (err) {
    console.error("Dashboard fetch error:", err);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

// ------------------- SERVER START -------------------
app.listen(5000, () =>
  console.log("🚀 Server running on http://localhost:5000")
);
