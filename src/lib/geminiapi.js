import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "../../.env") });

const geminiApiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const geminiModel =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

// console.log("API Key loaded:", !!geminiApiKey);

const geminiai = new GoogleGenAI({
  apiKey: geminiApiKey,
});

const embedText = async (text, retries = 5) => {
  try {
    const response = await geminiai.models.embedContent({
      model: geminiModel,
      contents: text,
    });

    return response.embeddings?.[0]?.values ?? [];
  } catch (error) {
    console.error("Error generating embedding:", error);

    if (retries > 0 && error?.status === 429) {
      const retryAfter =
        error?.details?.retryDelaySeconds ?? Math.pow(2, 5 - retries);

      const delay = retryAfter * 1000;

      console.warn(
        `Rate limit hit. Retrying in ${delay}ms. Retries left: ${retries}`
      );

      await new Promise((resolve) => setTimeout(resolve, delay));

      return embedText(text, retries - 1);
    }

    throw error;
  }
};

export const geminiApiEmbedding = async (chunk) => {
  try {
    const embedding = await embedText(chunk);
    console.log(
      "Embedding generated for chunk.",
    );
    return embedding;
  } catch (error) {
    console.log("Error generating embedding from API:", error);
    throw error;
  }
};

// geminiApiEmbedding("Enfield North AmericaRoyal Enfield UKRoyal Enfield BrazilRoyal Enfield ThailandHarris Performance ProductsWebsitewww.royalenfield.com").then(embedding => {
//     console.log('Embedding generated successfully:', embedding);
// });