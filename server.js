require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false
  }
});

app.get("/", (req, res) => {
  res.send("MyDeck API is running");
});

app.get("/questions", async (req, res) => {
  const { userId } = req.query;

  try {
    const result = await pool.query(
      "SELECT * FROM questions WHERE user_id = $1 ORDER BY id DESC",
      [userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.get("/categories", async (req, res) => {
  const { userId } = req.query;

  try {
    const result = await pool.query(
      "SELECT id, name FROM categories WHERE user_id = $1 ORDER BY name",
      [userId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/categories", async (req, res) => {
  try {
    const { name, userId } = req.body;

    const result = await pool.query(
      "INSERT INTO categories (name, user_id) VALUES ($1, $2) RETURNING *",
      [name, userId]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/register", async (req, res) => {

  const { username, password } = req.body;

  try {

    const result = await pool.query(
      "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING *",
      [username, password]
    );

    res.json(result.rows[0]);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Database error"
    });

  }

});

app.post("/login", async (req, res) => {

  const { username, password } = req.body;

  try {

    const result = await pool.query(
      "SELECT id, username FROM users WHERE username = $1 AND password = $2",
      [username, password]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    res.json(result.rows[0]);

  } catch (error) {

    console.error(error);

    res.status(500).json({
      error: "Database error"
    });

  }

});

app.put("/categories/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const result = await pool.query(
      "UPDATE categories SET name = $1 WHERE id = $2 RETURNING *",
      [name, id]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.delete("/categories/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      "DELETE FROM categories WHERE id = $1 RETURNING *",
      [id]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/questions", async (req, res) => {
  const { category, question, answer, userId } = req.body;

  try {
    const result = await pool.query(
  `INSERT INTO questions
  (category, question, answer, user_id)
  VALUES ($1, $2, $3, $4)
  RETURNING *`,
  [category, question, answer, userId]
);

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });  }
});

app.delete("/questions/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      "DELETE FROM questions WHERE id = $1 RETURNING *",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Question not found"
      });
    }

    res.json({
      message: "Question deleted",
      deleted: result.rows[0]
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Database error"
    });
  }
});

app.put("/questions/:id", async (req, res) => {
  const { id } = req.params;
  const { category, question, answer } = req.body;

  try {
    const result = await pool.query(
      "UPDATE questions SET category = $1, question = $2, answer = $3 WHERE id = $4 RETURNING *",
      [category, question, answer, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Question not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.post("/results", async (req, res) => {
  const { userId, category, correct, total, rate } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO results
      (user_id, category, correct, total, rate)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [userId, category, correct, total, rate]
    );

    res.json(result.rows[0]);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.get("/results", async (req, res) => {
  const { userId } = req.query;

  try {
    const result = await pool.query(
      `SELECT *
       FROM results
       WHERE user_id = $1
       ORDER BY created_at`,
      [userId]
    );

    res.json(result.rows);

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});

app.listen(port, () => {
  console.log(`MyDeck API running on port ${port}`);
});

app.delete("/users/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query("DELETE FROM results WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM questions WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM categories WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM users WHERE id = $1", [id]);

    res.json({ message: "削除しました" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database error" });
  }
});
