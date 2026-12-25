# Fitness app backend

FastAPI backend for Module 1: User Management.

## Setup

1. Create and activate a virtual environment:

   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   ```

2. Install dependencies:

   ```powershell
   python -m pip install -r requirements.txt
   ```

3. Copy `.env.example` to `.env` and set your PostgreSQL connection string and a
   long, random `JWT_SECRET_KEY`. Do not commit `.env`.

4. Start the development server from this directory:

   ```powershell
   uvicorn app.main:app --reload
   ```

Once the API is running, Swagger UI is available at
`http://127.0.0.1:8000/docs`.
