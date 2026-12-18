import statistics
import time
from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

import config
from auth.accounts import router as auth_router
from database import engine
from journals import router as journals_router
from media import router as media_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Schema changes are applied with Alembic (`alembic upgrade head`), not at startup.
    yield
    engine.dispose()


app = FastAPI(lifespan=lifespan)
app.include_router(auth_router)
app.include_router(journals_router)
app.include_router(media_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=config.CORS_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


# ==========================================
# Dev-only instrumentation (DEBUG=true)
# ==========================================
if config.DEBUG:
    MAX_SAMPLES = 1000
    save_latencies_ms: list[float] = []

    @app.middleware("http")
    async def time_page_syncs(request: Request, call_next):
        """Server-side latency of autosaves (PUT /journals/{id}/pages)."""
        start = time.perf_counter()
        response = await call_next(request)
        if request.method == "PUT" and request.url.path.endswith("/pages"):
            elapsed_ms = (time.perf_counter() - start) * 1000
            save_latencies_ms.append(elapsed_ms)
            del save_latencies_ms[:-MAX_SAMPLES]  # keep only the most recent samples
            print(f"[latency] PUT {request.url.path} {response.status_code} {elapsed_ms:.1f}ms")
        return response

    @app.get("/debug/latency")
    def latency_stats():
        if not save_latencies_ms:
            return {"count": 0}
        data = sorted(save_latencies_ms)
        return {
            "count": len(data),
            "mean_ms": round(statistics.mean(data), 1),
            "median_ms": round(statistics.median(data), 1),
            "p95_ms": round(data[int(0.95 * (len(data) - 1))], 1),
            "min_ms": round(data[0], 1),
            "max_ms": round(data[-1], 1),
        }


if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
