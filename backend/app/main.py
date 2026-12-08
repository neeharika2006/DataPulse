
from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from .database import initialize_database, get_connection
from .etl import process_csv

initialize_database()

app = FastAPI(
    title="DataPulse API",
    description="Intelligent Data Pipeline and Analytics Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to DataPulse API",
        "status": "running"
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}


@app.post("/api/ingest")
async def ingest_data(file: UploadFile = File(...)):

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Only CSV files are supported"
        )

    content = await file.read()

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="File size exceeds 5 MB limit"
        )

    try:
        result = process_csv(content, file.filename)
        return {
            "message": "Pipeline executed successfully",
            "summary": result
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))


@app.get("/api/metrics")
def get_metrics():

    with get_connection() as conn:

        totals = conn.execute("""
            SELECT
                COUNT(*) AS total_orders,
                COALESCE(SUM(
                    CASE WHEN status = 'paid'
                    THEN quantity * unit_price ELSE 0 END
                ), 0) AS revenue,
                SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END)
                    AS paid_orders,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END)
                    AS pending_orders
            FROM orders
        """).fetchone()

        runs = conn.execute("""
            SELECT COUNT(*) AS total_runs,
                   COALESCE(SUM(rejected_records), 0) AS rejected
            FROM pipeline_runs
        """).fetchone()

    return {
        "total_orders": totals["total_orders"],
        "revenue": round(totals["revenue"], 2),
        "paid_orders": totals["paid_orders"] or 0,
        "pending_orders": totals["pending_orders"] or 0,
        "pipeline_runs": runs["total_runs"],
        "rejected_records": runs["rejected"]
    }


@app.get("/api/orders")
def get_orders(
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0)
):

    with get_connection() as conn:
        rows = conn.execute("""
            SELECT * FROM orders
            ORDER BY created_at DESC, order_id DESC
            LIMIT ? OFFSET ?
        """, (limit, offset)).fetchall()

    return [dict(row) for row in rows]


@app.get("/api/runs")
def get_runs():

    with get_connection() as conn:
        rows = conn.execute("""
            SELECT * FROM pipeline_runs
            ORDER BY id DESC
            LIMIT 50
        """).fetchall()

    return [dict(row) for row in rows]


@app.get("/api/rejections")
def get_rejections():

    with get_connection() as conn:
        rows = conn.execute("""
            SELECT * FROM rejected_records
            ORDER BY id DESC
            LIMIT 100
        """).fetchall()

    return [dict(row) for row in rows]
