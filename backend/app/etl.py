
import csv
import io
import json

from .database import get_connection


REQUIRED_COLUMNS = {
    "order_id",
    "customer",
    "product",
    "quantity",
    "unit_price",
    "status"
}

VALID_STATUSES = {"paid", "pending", "cancelled"}


def validate_order(row):
    for field in REQUIRED_COLUMNS:
        if not row.get(field) or not row[field].strip():
            return False, f"Missing {field}"

    try:
        quantity = int(row["quantity"])
        unit_price = float(row["unit_price"])
    except ValueError:
        return False, "Invalid numeric values"

    if quantity <= 0:
        return False, "Quantity must be positive"

    if unit_price < 0:
        return False, "Price cannot be negative"

    if row["status"].lower() not in VALID_STATUSES:
        return False, "Invalid order status"

    return True, "Valid"


def process_csv(file_content, filename):
    try:
        content = file_content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(content))

        if not reader.fieldnames:
            raise ValueError("CSV file is empty")

        reader.fieldnames = [
            field.strip() for field in reader.fieldnames
        ]

        if not REQUIRED_COLUMNS.issubset(set(reader.fieldnames)):
            missing = REQUIRED_COLUMNS - set(reader.fieldnames)
            raise ValueError(f"Missing columns: {sorted(missing)}")

        rows = list(reader)

    except (UnicodeDecodeError, csv.Error) as exc:
        raise ValueError("Invalid CSV file") from exc

    inserted = 0
    rejected = []
    duplicates = 0
    seen_ids = set()

    with get_connection() as conn:

        for row in rows:
            order = {
                key: (value or "").strip()
                for key, value in row.items()
                if key is not None
            }

            is_valid, reason = validate_order(order)

            if not is_valid:
                rejected.append((json.dumps(order), reason))
                continue

            order_id = order["order_id"]

            if order_id in seen_ids:
                duplicates += 1
                continue

            seen_ids.add(order_id)

            existing = conn.execute(
                "SELECT 1 FROM orders WHERE order_id = ?",
                (order_id,)
            ).fetchone()

            if existing:
                duplicates += 1
                continue

            conn.execute("""
                INSERT INTO orders
                (order_id, customer, product, quantity, unit_price, status)
                VALUES (?, ?, ?, ?, ?, ?)
            """, (
                order_id,
                order["customer"],
                order["product"],
                int(order["quantity"]),
                float(order["unit_price"]),
                order["status"].lower()
            ))

            inserted += 1

        cursor = conn.execute("""
            INSERT INTO pipeline_runs
            (filename, total_records, inserted_records,
             rejected_records, duplicate_records)
            VALUES (?, ?, ?, ?, ?)
        """, (
            filename,
            len(rows),
            inserted,
            len(rejected),
            duplicates
        ))

        run_id = cursor.lastrowid

        for raw_data, reason in rejected:
            conn.execute("""
                INSERT INTO rejected_records
                (run_id, raw_data, reason)
                VALUES (?, ?, ?)
            """, (run_id, raw_data, reason))

    return {
        "run_id": run_id,
        "total_records": len(rows),
        "inserted_records": inserted,
        "rejected_records": len(rejected),
        "duplicate_records": duplicates
    }
