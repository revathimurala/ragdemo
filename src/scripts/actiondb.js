import { client } from "../lib/db.js";

let collection = null;

const COLLECTION_NAME = "resume";

// --------------------------------------------------
// ChromaDB Heartbeat
// --------------------------------------------------

const chromaHeartbeat = async () => {COLLECTION_NAME
  try {
    await client.heartbeat();

    console.log("ChromaDB heartbeat successful.");

    return true;
  } catch (error) {
    console.error(
      "ChromaDB heartbeat failed:",
      error
    );

    return false;
  }
};
chromaHeartbeat();
// --------------------------------------------------
// Get ChromaDB Collection
// --------------------------------------------------

export const getCollection = async () => {
  try {
    // If collection already exists in memory,
    // return it
    if (collection) {
      return collection;
    }

    // Check ChromaDB
    const isHealthy = await chromaHeartbeat();

    if (!isHealthy) {
      throw new Error(
        "ChromaDB is not available."
      );
    }

    console.log(
      `Connecting to collection: ${COLLECTION_NAME}`
    );

    // Get existing collection or create it
    collection =
      await client.getOrCreateCollection({
        name: COLLECTION_NAME,
        embeddingFunction: null,
      });

    console.log(
      `Connected to collection: ${COLLECTION_NAME}`
    );

    return collection;
  } catch (error) {
    console.error(
      "Failed to initialize ChromaDB collection:",
      error
    );

    throw error;
  }
};
getCollection();
// --------------------------------------------------
// Insert Single Vector
// --------------------------------------------------

export const insertData = async (data) => {
  try {
    const collection =
      await getCollection();

    await collection.add({
      ids: [data.id],

      embeddings: [data.values],

      documents: [data.document],

      metadatas: [data.metadata],

      uris: [data.metadata.url],
    });

    console.log(
      `Vector inserted successfully: ${data.id}`
    );
  } catch (error) {
    console.error(
      `Failed to insert vector: ${data.id}`,
      error
    );

    throw error;
  }
};

// --------------------------------------------------
// Insert Multiple Vectors
// --------------------------------------------------

export const insertBatchData = async (
  data
) => {
  try {
    if (!data || data.length === 0) {
      console.log(
        "No vectors provided for batch insert."
      );

      return;
    }

    const collection =
      await getCollection();

    const dimension =
      data[0]?.values?.length;

    console.log(
      `Starting batch insert. Records: ${data.length}, Dimension: ${dimension}`
    );

    await collection.add({
      ids: data.map(
        (item) => item.id
      ),

      embeddings: data.map(
        (item) => item.values
      ),

      documents: data.map(
        (item) => item.document
      ),

      metadatas: data.map(
        (item) => item.metadata
      ),

      uris: data.map(
        (item) => item.metadata.url
      ),
    });

    console.log(
      `Batch insert completed. ${data.length} vectors inserted.`
    );
  } catch (error) {
    console.error(
      "Batch insert failed:",
      error
    );

    throw error;
  }
};

// --------------------------------------------------
// Query Vectors
// --------------------------------------------------

export const queryData = async (
  queryEmbedding,
  topK = 5
) => {
  try {
    const collection =
      await getCollection();

    const result =
      await collection.query({
        queryEmbeddings: [
          queryEmbedding,
        ],

        nResults: topK,

        include: [
          "documents",
          "metadatas",
          "uris",
        ],
      });

    console.log(
      `Query executed successfully. Found ${result.documents?.[0]?.length ?? 0
      } results.`
    );

    return result;
  } catch (error) {
    console.error(
      "Query execution failed:",
      error
    );

    throw error;
  }
};