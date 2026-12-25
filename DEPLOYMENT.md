# PathFinder Deployment Guide

This guide covers running **PathFinder** locally and deploying it to production:
- **Backend (FastAPI)**: [Render](https://render.com)
- **Frontend (Streamlit)**: [Streamlit Community Cloud](https://share.streamlit.io)
- **AI Services**: Google Gemini API & TinyFish API (plus optional remote Ollama for `/api/literature`)

---

## 1. Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env` to Git):

| Variable | Required | Where | Description |
| :--- | :--- | :--- | :--- |
| `GOOGLE_API_KEY` | Yes | Backend (Render) | Google Gemini API key |
| `TINYFISH_API_KEY` | Yes (for repo context) | Backend (Render) | TinyFish API key |
| `GOOGLE_MODEL` | No | Backend (Render) | Defaults to `gemini-2.5-flash` |
| `TINYFISH_API_URL` | No | Backend (Render) | Defaults to `https://api.fetch.tinyfish.ai` |
| `ALLOWED_ORIGINS` | No | Backend (Render) | Comma-separated CORS origins (e.g., your Streamlit app URL) |
| `OLLAMA_BASE_URL` | Only for Literature mode | Backend (Render) | URL of an Ollama server (e.g., `http://localhost:11434` locally) |
| `OLLAMA_MODEL` | No | Backend (Render) | Defaults to `llama3.1` |
| `OLLAMA_EMBEDDING_MODEL` | No | Backend (Render) | Defaults to `all-minilm` |
| `PATHFINDER_BACKEND_URL` | Yes (in Cloud) | Frontend (Streamlit) | Your Render backend URL, e.g. `https://pathfinder-api.onrender.com` |

---

## 2. Run Locally

```bash
# 1. Create and activate a virtual environment
python -m venv .venv
# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment variables
cp .env.example .env
# Edit .env and add your GOOGLE_API_KEY and TINYFISH_API_KEY

# 4. Start the FastAPI backend (Terminal 1)
uvicorn main:app --reload --host 0.0.0.0 --port 8000

# 5. Start the Streamlit frontend (Terminal 2)
streamlit run app.py
```

---

## 3. Deploy Backend on Render (FastAPI)

1. Push your repository to GitHub (make sure `.env` is **not** committed).
2. Log in to [Render](https://dashboard.render.com) and click **New +** -> **Web Service** (or **Blueprint** to use `render.yaml` automatically).
3. Connect your GitHub repository (`ashkits2007/PathFinder`).
4. Configure the service:
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
5. Under **Environment**, add:
   - `GOOGLE_API_KEY` = your Gemini API key
   - `TINYFISH_API_KEY` = your TinyFish API key
   - `ALLOWED_ORIGINS` = `*` (you can tighten this to your Streamlit Cloud URL after deploying the frontend)
6. Click **Create Web Service** and wait for the deploy to finish.
7. Verify it is live by visiting `https://<your-render-service>.onrender.com/health` — you should see `{"status":"ok","service":"PATHFINDER API"}`.

---

## 4. Deploy Frontend on Streamlit Community Cloud

1. Go to [Streamlit Community Cloud](https://share.streamlit.io) and click **New app**.
2. Select your GitHub repository (`ashkits2007/PathFinder`), branch `main`, and main file path `app.py`.
3. Click **Advanced settings...** -> **Secrets** and add:
   ```toml
   PATHFINDER_BACKEND_URL = "https://<your-render-service>.onrender.com"
   ```
   *(Replace `<your-render-service>` with your actual Render URL, with no trailing slash.)*
4. Click **Deploy!**.

---

## 5. Connecting Both Services

- The Streamlit frontend reads `PATHFINDER_BACKEND_URL` from `st.secrets` (or environment variables) and automatically sends requests to:
  - `POST <PATHFINDER_BACKEND_URL>/api/research`
  - `POST <PATHFINDER_BACKEND_URL>/api/literature`
- Once your Streamlit app is deployed, copy its URL (e.g. `https://your-app.streamlit.app`) and optionally set `ALLOWED_ORIGINS` on Render to that exact URL for tighter CORS security.
- **Note on Literature Mode (`/api/literature`)**: Render and Vercel do not run local Ollama. Literature mode will return a clear `503` message unless `OLLAMA_BASE_URL` is pointed at a hosted Ollama instance (and `requirements-local.txt` is installed for Ollama/Chroma RAG).

---

## 6. Deploy on Vercel (Services Mode: Web UI + FastAPI Backend)

This repository includes [vercel.json](vercel.json) (Vercel Services mode targeting `main:app`) and a lightweight web UI at [static/index.html](static/index.html) so Vercel serves both the **PathFinder 2.0** interface and FastAPI API from one service (`app`) without Streamlit WebSockets or oversized bundles:

1. Push the updated repository to GitHub.
2. In your Vercel project (**Settings → Environment Variables**), add:
   - `GOOGLE_API_KEY` = your Gemini API key
   - `TINYFISH_API_KEY` = your TinyFish API key
   - `GOOGLE_MODEL` = `gemini-2.5-flash` *(optional)*
   - `TINYFISH_API_URL` = `https://api.fetch.tinyfish.ai` *(optional)*
3. Trigger a redeploy on Vercel (or push to `main`).
4. Verify:
   - Browser `https://<your-vercel-domain>/` loads the PathFinder 2.0 web UI.
   - `https://<your-vercel-domain>/health` returns `{"status":"ok","service":"PATHFINDER API"}`.
   - `https://<your-vercel-domain>/docs` shows the FastAPI Swagger UI.

> **Vercel Serverless Notes**
> - `requirements.txt` intentionally excludes heavy packages (`streamlit`, `chromadb`, `onnxruntime`, `langchain-community`, `langchain-ollama`) to stay well under Vercel's 500 MB Python bundle limit.
> - Use `pip install -r requirements-local.txt` locally when running Streamlit (`app.py`) or Ollama/Chroma literature RAG mode.
> - Vercel serverless request bodies are capped at **4.5 MB**; larger literature uploads require Render or local hosting.

