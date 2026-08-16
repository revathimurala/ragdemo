import "dotenv/config";

import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

import { getCollection, insertBatchData } from "./actiondb.js";
import { geminiApiEmbedding } from "../lib/geminiapi.js";

import * as fs from "fs/promises";
import * as crypto from "crypto";

const PDF_FILE = "../ragdemo/data/revathiresumenew3.pdf";
console.log(PDF_FILE)
const BATCH_SIZE = 100;
const VECTORS_FILE = "vectors.ndjson";

// --------------------------------------------------
// 1. Load ChromaDB first
// --------------------------------------------------

const loadDB = async () => {
  try {
    console.log("Connecting to ChromaDB...");
    const collection = await getCollection();
    console.log("ChromaDB connected successfully.");
    return collection;
  } catch (error) {
    console.error("Failed to connect to ChromaDB:", error);
    throw error;
  }
};

// --------------------------------------------------
// 2. Load PDF
// --------------------------------------------------

const loadPdf = async (filePath) => {
  console.log("Loading PDF:", filePath);
  const loader = new PDFLoader(filePath);
  const docs = await loader.load();
  console.log("PDF loaded successfully.");
  console.log("Number of pages:", docs.length);
  return docs;
};
loadDB();
loadPdf(PDF_FILE);
// --------------------------------------------------
// 3. Text splitter
// --------------------------------------------------

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 512,
  chunkOverlap: 100,
});

// --------------------------------------------------
// 4. Load existing vectors
// --------------------------------------------------

const loadVectorsFromFile = async () => {
  try {
    const raw = await fs.readFile(
      VECTORS_FILE,
      "utf-8"
    );

    const vectors = raw
      .split("\n")
      .filter(Boolean)
      .map((line) => JSON.parse(line));

    console.log(
      `Loaded ${vectors.length} existing vectors.`
    );

    return vectors;
  } catch (error) {
    console.log(
      "No existing vectors found. Processing PDF..."
    );

    return null;
  }
};

// --------------------------------------------------
// 5. Process PDF
// --------------------------------------------------

const processPdf = async () => {
  console.log("Starting PDF processing...");

  const docs = await loadPdf(PDF_FILE);

  // Convert PDF pages into chunks
  const chunks = await splitter.splitDocuments(docs);

  console.log(
    `Created ${chunks.length} chunks from PDF.`
  );

  const vectors = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];

    const text = chunk.pageContent.trim();

    if (!text) {
      continue;
    }

    console.log(
      `Generating embedding ${i + 1}/${chunks.length}`
    );

    try {
      // Generate Gemini embedding
      const embedding =
        await geminiApiEmbedding(text);

      // Generate unique ID
      const id = crypto
        .createHash("sha256")
        .update(text)
        .digest("hex");

      vectors.push({
        id: id,

        values: embedding,

        document: text,

        metadata: {
          source: PDF_FILE,
          page:
            chunk.metadata?.loc?.pageNumber || null,
          chunkIndex: i,
        },
      });

      console.log(
        `Embedding generated for chunk ${i + 1}`
      );
    } catch (error) {
      console.error(
        `Embedding failed for chunk ${i + 1}:`,
        error
      );
    }
  }

  console.log(
    `Generated ${vectors.length} embeddings.`
  );

  return vectors;
};

// --------------------------------------------------
// 6. Save vectors
// --------------------------------------------------

const saveVectors = async (vectors) => {
  const data = vectors
    .map((vector) => JSON.stringify(vector))
    .join("\n");

  await fs.writeFile(
    VECTORS_FILE,
    data + "\n",
    "utf-8"
  );

  console.log(
    `Vectors saved to ${VECTORS_FILE}`
  );
};

// --------------------------------------------------
// 7. Insert into ChromaDB
// --------------------------------------------------

const insertIntoDB = async (vectors) => {
  console.log(
    `Inserting ${vectors.length} vectors into ChromaDB...`
  );

  for (
    let i = 0;
    i < vectors.length;
    i += BATCH_SIZE
  ) {
    const batch = vectors.slice(
      i,
      i + BATCH_SIZE
    );

    console.log(
      `Inserting batch ${Math.floor(i / BATCH_SIZE) + 1
      }`
    );

    await insertBatchData(batch);

    console.log(
      `Inserted ${batch.length} vectors.`
    );
  }

  console.log(
    "All vectors inserted into ChromaDB."
  );
};

// --------------------------------------------------
// 8. Main
// --------------------------------------------------

const main = async () => {
  try {
    // FIRST load/connect DB
    await loadDB();

    // THEN check existing vectors
    let vectors =
      await loadVectorsFromFile();

    // If vectors don't exist, process PDF
    if (!vectors) {
      vectors = await processPdf();

      await saveVectors(vectors);
    }

    // Insert vectors into ChromaDB
    await insertIntoDB(vectors);

    console.log(
      "PDF processing completed successfully."
    );
  } catch (error) {
    console.error(
      "PDF processing failed:",
      error
    );
  }
};

main();