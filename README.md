# RAG Q&A System - Resume Question & Answer Application

This is a **Retrieval-Augmented Generation (RAG)** application that allows you to ask questions about a PDF resume and get AI-generated answers based on the document content.

## 📋 Project Structure

```
ragdemo/
├── server.js                 # Express server with Q&A endpoint
├── .env                      # Environment variables
├── package.json
├── data/
│   └── revathiresumenew3.pdf # Source PDF document
└── src/
    ├── controllers/
    │   └── qaController.js   # Q&A logic (embed, query, generate)
    ├── lib/
    │   ├── db.js            # ChromaDB client setup
    │   └── geminiapi.js      # Gemini API wrapper
    └── scripts/
        ├── actiondb.js      # Database operations
        └── loaddb.js        # PDF loader & embeddings generator
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment Variables
Your `.env` file should contain:
```env
CHROMA_HOST=localhost
CHROMA_PORT=8000
GOOGLE_GENERATIVE_AI_API_KEY=your_gemini_api_key_here
```

### 3. Start ChromaDB (Vector Database)
```bash
# Using Docker
docker run -p 8000:8000 chromadb/chroma

# Or if you have ChromaDB installed locally
chroma run --host localhost --port 8000
```

### 4. Load PDF into Database
```bash
# This processes the PDF, generates embeddings, and stores them in ChromaDB
node src/scripts/loaddb.js
```

**What happens during loading:**
- Reads `data/revathiresumenew3.pdf`
- Splits PDF into chunks (512 characters, 100 overlap)
- Generates embeddings for each chunk using Gemini API
- Stores vectors in ChromaDB for retrieval

### 5. Start the Server
```bash
node server.js
```

You'll see:
```
========================================
Server is running on port 3000
========================================
API endpoints:
  GET  http://localhost:3000/
  POST http://localhost:3000/ask
========================================
```

## 📡 API Usage

### Health Check
```bash
curl http://localhost:3000/
```

**Response:**
```json
{
  "status": "running",
  "message": "RAG Q&A Server",
  "endpoints": {
    "GET": "/",
    "POST": "/ask"
  }
}
```

### Ask a Question (RAG Pipeline)
```bash
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What are your technical skills?"}'
```

**Request Body:**
```json
{
  "question": "What programming languages does the candidate know?"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "question": "What programming languages does the candidate know?",
    "answer": "Based on the resume, the candidate has expertise in JavaScript, Python, Java, and TypeScript. They have professional experience with React, Node.js, and Express.js frameworks...",
    "sources": [
      {
        "content": "JavaScript, Python, Java, TypeScript, React, Node.js...",
        "page": 1
      },
      {
        "content": "Full-stack development with modern web technologies...",
        "page": 1
      }
    ]
  }
}
```

## 🔄 How the RAG Pipeline Works

### Step 1: Question Embedding
- User asks a question
- Question is converted to a vector embedding using Gemini API

### Step 2: Vector Search in ChromaDB
- The question embedding is used to search ChromaDB
- Returns the 5 most similar document chunks from the PDF

### Step 3: Context Preparation
- Retrieved chunks are combined to create context

### Step 4: Answer Generation
- Context + Question are sent to Gemini API
- Gemini generates an accurate answer based on the context

### Step 5: Response
- Server returns the answer with source references

## 📝 Example Queries

```bash
# What is in the resume?
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "Tell me about the work experience"}'

# Specific skills
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What are the technical skills?"}'

# Education
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What is the educational background?"}'

# Projects
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "What projects have been worked on?"}'
```

## 🔧 Configuration

### Adjust Number of Retrieved Documents
Edit `src/controllers/qaController.js`, line with `NUM_RESULTS`:
```javascript
const NUM_RESULTS = 5; // Change this number (default: 5)
```

### Adjust Chunk Size for PDF Processing
Edit `src/scripts/loaddb.js`, line with `RecursiveCharacterTextSplitter`:
```javascript
const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 512,      // Change chunk size
  chunkOverlap: 100,   // Change overlap
});
```

### Change Gemini Model
Edit `src/lib/geminiapi.js`:
```javascript
const geminiModel = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
```

## 🐛 Troubleshooting

### ChromaDB Connection Error
```
Error: ChromaDB is not available
```
**Solution:** Make sure ChromaDB is running on `localhost:8000`

### API Key Not Found
```
API key should be set when using the Gemini API
```
**Solution:** Check that `GOOGLE_GENERATIVE_AI_API_KEY` is set in `.env`

### PDF Not Found
```
Error: Cannot find module or file
```
**Solution:** Ensure PDF exists at `data/revathiresumenew3.pdf`

### Module Import Errors
**Solution:** Make sure `package.json` has `"type": "module"` for ES6 imports

## 📦 Dependencies

- **express**: Web framework
- **dotenv**: Environment variables
- **@google/genai**: Gemini API client
- **chromadb**: Vector database
- **@langchain/community**: PDF loader and text splitters
- **jsdom**: DOM parsing for web content
- **cors**: Cross-origin requests

## 🔐 Security Notes

- Never commit `.env` file to version control
- Keep your `GOOGLE_GENERATIVE_AI_API_KEY` private
- Validate all user inputs on the server
- Consider adding authentication for production use

## 🚦 Next Steps

1. Replace the sample PDF with your own document
2. Run `node src/scripts/loaddb.js` to load the new PDF
3. Update any configuration as needed
4. Start querying with your custom data!

## 📚 Additional Resources

- [Gemini API Documentation](https://ai.google.dev/)
- [ChromaDB Documentation](https://docs.trychroma.com/)
- [LangChain Documentation](https://js.langchain.com/)
- [Express.js Guide](https://expressjs.com/)

---

**Enjoy your RAG-powered Q&A system! 🎉**
