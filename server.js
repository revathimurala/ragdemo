import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleQuestion } from "./src/controllers/qaController.js";

const app = express();

// --------------------------------------------------
// Middleware
// --------------------------------------------------
app.use(cors());
app.use(express.json());

// --------------------------------------------------
// Routes
// --------------------------------------------------

// Health check endpoint
app.get("/", (req, res) => {
  res.json({
    status: "running",
    message: "RAG Q&A Server",
    endpoints: {
      GET: "/",
      POST: "/ask",
    },
  });
});

// --------------------------------------------------
// POST /ask - Main Q&A endpoint
// --------------------------------------------------
app.post("/ask", async (req, res) => {
  try {
    const { question } = req.body;

    // Validate request
    if (!question || typeof question !== "string") {
      return res.status(400).json({
        error: "Invalid request",
        message: "Please provide a 'question' as a string in the request body",
      });
    }

    if (question.trim().length === 0) {
      return res.status(400).json({
        error: "Empty question",
        message: "Question cannot be empty",
      });
    }

    // Process question through RAG pipeline
    const result = await handleQuestion(question.trim());

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in /ask endpoint:", error);

    res.status(500).json({
      success: false,
      error: "Failed to process question",
      message: error.message || "Internal server error",
    });
  }
});

// --------------------------------------------------
// Error handling middleware
// --------------------------------------------------
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: err.message,
  });
});

// --------------------------------------------------
// Start server
// --------------------------------------------------
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`Server is running on port ${PORT}`);
  console.log(`========================================`);
  console.log(`API endpoints:`);
  console.log(`  GET  http://localhost:${PORT}/`);
  console.log(`  POST http://localhost:${PORT}/ask`);
  console.log(`========================================\n`);
});