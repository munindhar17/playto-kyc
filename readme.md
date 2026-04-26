# Playto KYC — Founding Engineering Challenge

KYC onboarding system for Playto Pay. Merchants submit identity documents, reviewers approve or reject them.

## Stack
- Backend: Django + Django REST Framework
- Frontend: React + Tailwind CSS + Vite
- Database: SQLite
- Auth: Token Authentication

## Setup Instructions

### 1. Clone the repo
```bash
git clone <your-repo-url>
cd playto-kyc
```

### 2. Backend setup
```bash
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

pip install django djangorestframework pillow python-dotenv

cd backend
python manage.py migrate
python seed.py
python manage.py runserver
```

### 3. Frontend setup
```bash
cd frontend
npm install
npm run dev
```

### 4. Open the app
Visit http://localhost:5173

## Test Credentials
| User | Password | Role |
|------|----------|------|
| merchant1 | pass1234 | Merchant (draft) |
| merchant2 | pass1234 | Merchant (under_review) |
| reviewer1 | pass1234 | Reviewer |

## Running Tests
```bash
cd backend
python manage.py test kyc
```

## API Endpoints
```
POST /api/v1/auth/register/
POST /api/v1/auth/login/
GET  /api/v1/auth/me/
GET  /api/v1/kyc/my-submission/
POST /api/v1/kyc/my-submission/
POST /api/v1/kyc/submit/
GET  /api/v1/kyc/queue/
GET  /api/v1/kyc/<id>/
POST /api/v1/kyc/<id>/action/
```