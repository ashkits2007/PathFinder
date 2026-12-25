"""Combined Pathfinder FastAPI backend.

Routes:
- GET / and /health
- POST /api/research (JSON, Gemini/LangGraph)
- POST /api/literature (multipart form with optional PDF/TXT/PPTX files)
"""

import os
import tempfile
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from agent import (
    OllamaConfigurationError,
    agent_app,
    format_docs,
    load_documents,
    process_documents_and_run_chain,
)

app = FastAPI(title="PATHFINDER API", version="2.1")
INDEX_HTML_PATH = Path(__file__).resolve().parent / "static" / "index.html"

_raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
_allowed_origins = [origin.strip().rstrip("/") for origin in _raw_origins.split(",") if origin.strip()] or ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    # Server-to-server requests from Streamlit do not send cookies or credentials.
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_UPLOAD_BYTES = 20 * 1024 * 1024
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".pptx"}


class ResearchRequest(BaseModel):
    query: str = Field(min_length=1, max_length=10_000)
    repo_link: Optional[str] = ""
    response_language: str = "English"


class ResearchResponse(BaseModel):
    status: str
    domain: str
    plan: str
    raw_markdown: str


@app.get("/")
async def root(request: Request):
    accept = request.headers.get("accept", "").lower()
    if "text/html" in accept and INDEX_HTML_PATH.is_file():
        return FileResponse(INDEX_HTML_PATH, media_type="text/html")
    return {"status": "online", "message": "Pathfinder API is active"}


@app.get("/ui", include_in_schema=False)
async def web_ui():
    if not INDEX_HTML_PATH.is_file():
        raise HTTPException(status_code=404, detail="Web UI asset not found.")
    return FileResponse(INDEX_HTML_PATH, media_type="text/html")


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "PATHFINDER API"}


@app.post("/api/research", response_model=ResearchResponse)
async def run_research_agent(request: ResearchRequest):
    """Run the LangGraph software/theoretical research workflow."""
    query_clean = request.query.strip()
    if not query_clean:
        raise HTTPException(status_code=422, detail="Query must not be empty.")
    initial_state = {
        "query": query_clean,
        "repo_link": (request.repo_link or "").strip(),
        "response_language": request.response_language,
        "domain": "",
        "fetched_markdown": "",
        "plan": "",
    }
    try:
        final_state = await run_in_threadpool(agent_app.invoke, initial_state)
        return ResearchResponse(
            status="success",
            domain=final_state.get("domain", "theoretical"),
            plan=final_state.get("plan", ""),
            raw_markdown=final_state.get("fetched_markdown", ""),
        )
    except Exception as exc:
        # Keep server-side credentials and provider details out of API responses.
        raise HTTPException(status_code=500, detail="Research agent execution failed.") from exc


@app.post("/api/literature")
async def run_literature_agent(
    query: str = Form(...),
    response_language: str = Form("English"),
    doc_link: Optional[str] = Form(None),
    files: Optional[list[UploadFile]] = File(default=None),
):
    """Accept the multipart contract sent by the Streamlit literature UI."""
    query_clean = query.strip()
    if not query_clean:
        raise HTTPException(status_code=422, detail="Query must not be empty.")
    saved_paths: list[str] = []
    parsed_files: list[str] = []
    total_bytes = 0
    try:
        with tempfile.TemporaryDirectory(prefix="pathfinder_uploads_") as temp_dir:
            for uploaded in files or []:
                filename = Path(uploaded.filename or "upload").name
                suffix = Path(filename).suffix.lower()
                if suffix not in ALLOWED_EXTENSIONS:
                    raise HTTPException(
                        status_code=415,
                        detail=f"Unsupported file type for {filename}. Upload PDF, TXT, or PPTX files.",
                    )

                content = await uploaded.read()
                total_bytes += len(content)
                if total_bytes > MAX_UPLOAD_BYTES:
                    raise HTTPException(status_code=413, detail="Uploaded files exceed the 20 MB limit.")

                destination = Path(temp_dir) / f"{len(saved_paths)}_{Path(filename).name}"
                destination.write_bytes(content)
                saved_paths.append(str(destination))
                parsed_files.append(filename)
                await uploaded.close()

            try:
                documents = await run_in_threadpool(load_documents, saved_paths)
                raw_markdown = format_docs(documents)
            except Exception as exc:
                raise HTTPException(
                    status_code=422,
                    detail="One or more uploaded documents could not be read. Verify the PDF, TXT, or PPTX files are valid and not corrupted.",
                ) from exc

            try:
                answer = await run_in_threadpool(
                    process_documents_and_run_chain,
                    query=query_clean,
                    repo_url=(doc_link or "").strip() or None,
                    pdf_paths=saved_paths,
                    response_language=response_language,
                    documents=documents,
                )
            except OllamaConfigurationError as exc:
                if not os.getenv("OLLAMA_BASE_URL", "").strip():
                    detail = "Literature analysis is unavailable because the cloud Ollama endpoint is not configured (set OLLAMA_BASE_URL)."
                elif "not installed" in str(exc).lower():
                    detail = "Literature analysis is unavailable in this serverless deployment because optional Ollama/Chroma packages are not installed. Use requirements-local.txt to enable it."
                else:
                    detail = "Literature analysis is unavailable due to an invalid Ollama configuration. Check OLLAMA_BASE_URL and OLLAMA_TIMEOUT."
                raise HTTPException(status_code=503, detail=detail) from exc
            except Exception as exc:
                raise HTTPException(
                    status_code=503,
                    detail="Literature analysis failed. Verify that the configured Ollama endpoint is reachable and the required models are available.",
                ) from exc

        return {
            "status": "success",
            "domain": "theoretical",
            "plan": answer,
            "raw_markdown": raw_markdown if raw_markdown else "No extracted file text; answered from the question and reference URL.",
        }
    finally:
        for uploaded in files or []:
            await uploaded.close()


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
