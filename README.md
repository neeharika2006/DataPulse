# DataPulse – Intelligent Data Pipeline & Analytics Platform

DataPulse is a full-stack data pipeline and analytics platform designed to ingest CSV datasets, validate records, identify duplicates, store clean data, and present meaningful insights through an interactive dashboard.

## Features

- **CSV Data Ingestion:** Upload CSV files through the web dashboard.
- **Data Validation:** Validate required fields, numeric values, quantities, prices, and order statuses.
- **Duplicate Detection:** Identify duplicate records and prevent repeated order insertion.
- **Rejected Record Tracking:** Store invalid records along with their rejection reasons.
- **Database Management:** Persist processed records using SQLite.
- **Analytics Dashboard:** Visualize order counts, revenue, and order statuses.
- **Pipeline History:** Track CSV processing runs and ingestion summaries.
- **Automated Testing:** Verify data validation and CSV processing using Pytest.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| Database | SQLite |
| Data Processing | Python CSV module |
| Testing | Pytest |
| Charts | Recharts |
| Icons | Lucide React |
| Version Control | Git, GitHub |

## Architecture

```text
                USER
                  |
                  v
          REACT DASHBOARD
                  |
                  v
             FASTAPI
                  |
          CSV INGESTION
                  |
                  v
         DATA VALIDATION
                  |
        +---------+---------+
        |         |         |
        v         v         v
     Valid     Invalid   Duplicates
     Records   Records   Detected
        |         |
        v         v
      SQLITE DATABASE
        |
        v
    ANALYTICS API
        |
        v
    REACT DASHBOARD
```

## Project Structure

```text
DataPulse/
|
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── database.py
│   │   └── etl.py
│   ├── tests/
│   │   ├── test_etl.py
│   │   └── test_pipeline.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
│
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/neeharika2006/DataPulse.git
cd DataPulse
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
python -m uvicorn app.main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local frontend URL displayed in the terminal, usually:

`http://localhost:5173`

### 4. Run automated tests

From the backend directory, activate the virtual environment and run:

```bash
python -m pytest -v
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | API welcome message |
| GET | `/api/health` | Backend health check |
| POST | `/api/ingest` | Upload and process CSV |
| GET | `/api/metrics` | Retrieve analytics metrics |
| GET | `/api/orders` | Retrieve processed orders |
| GET | `/api/runs` | Retrieve pipeline history |
| GET | `/api/rejections` | Retrieve rejected records |

## Current Testing

The project currently includes automated tests for:

- Valid order validation
- Invalid quantity validation
- Invalid order status
- CSV insertion, rejection, and duplicate detection

## Future Improvements

- Data quality scoring and profiling
- Anomaly detection
- Pipeline execution monitoring
- Improved analytics and reporting
- Deployment to a cloud platform

## Author

**Neeharika Reddy**

GitHub: [@neeharika2006](https://github.com/neeharika2006)