# STUDYMATE AI — Langflow Implementation Guide

## Overview

STUDYMATE AI uses IBM Langflow for visual orchestration of 6 AI workflow pipelines.
Each flow can be imported directly into Langflow via the UI.

---

## Prerequisites

1. A running Langflow instance (self-hosted or IBM Cloud hosted)
2. IBM Cloud API Key with watsonx.ai access
3. A watsonx.ai Project ID

---

## Flow Files

| File | Flow | Purpose |
|------|------|---------|
| `flow1_document_processing.json` | Document Processing | Upload → Extract → Embed → ChromaDB |
| `flow3_ai_tutor_rag.json` | AI Tutor (RAG) | Question → Retrieve → Granite → Cited Answer |

Additional flows to create manually in Langflow:
- **Flow 2**: Smart Notes — Retrieve → IBM Granite → Structured Notes
- **Flow 4**: Exam Intelligence — Syllabus+Papers → Topic Extraction → Ranking → Questions
- **Flow 5**: Adaptive Planner — Profile+Performance → IBM Granite → Study Schedule
- **Flow 6**: Knowledge Gap Detection — Quiz Results → Analysis → Recommendations

---

## Importing Flows into Langflow

1. Open your Langflow instance in a browser
2. Click **"New Flow"** → **"Import"**
3. Upload the JSON file from `langflow/flows/`
4. Set environment variables for your IBM credentials in the component settings

---

## Connecting to STUDYMATE AI Backend

1. After importing flows, note the **Flow ID** for each flow from the URL
2. Update your backend `.env`:
   ```
   LANGFLOW_URL=https://your-langflow-instance.com
   LANGFLOW_TOKEN=your-api-token
   ```
3. The `/api/agents/{agent_name}` endpoint will automatically route to Langflow flows

---

## IBM Components Used

### IBM watsonx Embeddings
- **Model**: `ibm/slate-125m-english-rtrvr`
- **Purpose**: Semantic search and document retrieval (RAG)
- **In Langflow**: Search for "WatsonxEmbeddings" in components

### IBM Granite Language Model
- **Model**: `ibm/granite-13b-instruct-v2`
- **Purpose**: Text generation, notes, summaries, tutoring
- **In Langflow**: Search for "WatsonxLLM" or "IBMWatsonxLLM"

---

## Flow Variable Configuration

In each Langflow flow, set these variables:
- `IBM Cloud API Key` → your `WATSONX_API_KEY`
- `watsonx Project ID` → your `WATSONX_PROJECT_ID`
- `watsonx URL` → `https://us-south.ml.cloud.ibm.com`

---

## Notes

- Langflow flows can be tested directly in the Langflow Playground
- The backend falls back to direct IBM watsonx.ai API calls if Langflow is unavailable
- Demo mode (no credentials) uses simulated responses clearly marked as such
