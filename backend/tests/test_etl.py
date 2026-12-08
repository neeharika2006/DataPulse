
import pytest

from app.etl import validate_order


def test_valid_order():
    order = {
        "order_id": "ORD101",
        "customer": "Ananya",
        "product": "Laptop",
        "quantity": "1",
        "unit_price": "55000",
        "status": "paid"
    }

    is_valid, reason = validate_order(order)

    assert is_valid is True
    assert reason == "Valid"


def test_invalid_quantity():
    order = {
        "order_id": "ORD102",
        "customer": "Rahul",
        "product": "Mouse",
        "quantity": "0",
        "unit_price": "500",
        "status": "paid"
    }

    is_valid, reason = validate_order(order)

    assert is_valid is False
    assert reason == "Quantity must be positive"


def test_invalid_status():
    order = {
        "order_id": "ORD103",
        "customer": "Priya",
        "product": "Keyboard",
        "quantity": "1",
        "unit_price": "1500",
        "status": "unknown"
    }

    is_valid, reason = validate_order(order)

    assert is_valid is False
    assert reason == "Invalid order status"
