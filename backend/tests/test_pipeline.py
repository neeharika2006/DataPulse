
import pytest

from app.etl import process_csv
from app.database import get_connection


def test_csv_pipeline(tmp_path, monkeypatch):
    test_db = tmp_path / "test_datapulse.db"

    def test_connection():
        import sqlite3
        conn = sqlite3.connect(test_db)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    monkeypatch.setattr("app.etl.get_connection", test_connection)

    with test_connection() as conn:
        conn.execute("""
            CREATE TABLE orders (
                order_id TEXT PRIMARY KEY,
                customer TEXT NOT NULL,
                product TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                unit_price REAL NOT NULL,
                status TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE pipeline_runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                total_records INTEGER,
                inserted_records INTEGER,
                rejected_records INTEGER,
                duplicate_records INTEGER,
                executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE rejected_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER,
                raw_data TEXT,
                reason TEXT,
                FOREIGN KEY (run_id) REFERENCES pipeline_runs(id)
            )
        """)

    csv_data = b"""order_id,customer,product,quantity,unit_price,status
ORD101,Ananya,Laptop,1,55000,paid
ORD102,Rahul,Mouse,0,500,paid
ORD103,Priya,Keyboard,1,1500,paid
ORD101,Ananya,Laptop,1,55000,paid
"""

    result = process_csv(csv_data, "test_orders.csv")

    assert result["total_records"] == 4
    assert result["inserted_records"] == 2
    assert result["rejected_records"] == 1
    assert result["duplicate_records"] == 1

    with test_connection() as conn:
        orders = conn.execute(
            "SELECT COUNT(*) FROM orders"
        ).fetchone()[0]

        rejected = conn.execute(
            "SELECT COUNT(*) FROM rejected_records"
        ).fetchone()[0]

        assert orders == 2
        assert rejected == 1
