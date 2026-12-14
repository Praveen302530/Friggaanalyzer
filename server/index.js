import express from "express";
import cors from "cors";
import { analyzeRepository } from "./analyzer.js";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Change Impact Radar API" });
});

app.post("/api/analyze", async (req, res) => {
  const { repoPath, changedFiles = [] } = req.body || {};

  if (!repoPath || typeof repoPath !== "string") {
    return res.status(400).json({ error: "Enter an absolute path to your local repository." });
  }
  if (!Array.isArray(changedFiles)) {
    return res.status(400).json({ error: "changedFiles must be an array." });
  }

  try {
    const result = await analyzeRepository(repoPath, changedFiles);
    return res.json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || "Analysis failed." });
  }
});

app.listen(PORT, () => {
  console.log(`Change Impact Radar API running at http://localhost:${PORT}`);
});
