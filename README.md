# ⚡ HireSync — Smart Job Portal

A full-stack MERN job portal with role-based authentication, job postings, end-to-end application workflows, and an AI-powered resume–job matching engine.

## Features

- **Role-Based Auth** — JWT-secured registration/login for candidates and recruiters
- **Job Management** — Full CRUD for job postings (recruiter only)
- **Smart Matching Engine** — Keyword extraction & weighted scoring (Skills 50%, Requirements 30%, Description 20%)
- **Auto-Shortlisting** — Candidates with ≥75% match score are auto-shortlisted
- **Application Workflow** — Status transitions: Applied → Reviewed → Shortlisted → Rejected → Hired
- **Premium Dark UI** — Glassmorphism, gradients, micro-animations

## Tech Stack

| Layer     | Tech                          |
|-----------|-------------------------------|
| Frontend  | React 18, React Router, Axios |
| Backend   | Node.js, Express.js           |
| Database  | MongoDB, Mongoose             |
| Auth      | JWT, bcryptjs                 |

## Getting Started

### Prerequisites
- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)

### 1. Start the Backend
```bash
cd file1/server
npm install          # already done
node server.js       # starts on port 5000
```

### 2. Start the Frontend
```bash
cd file1/client
npm install          # already done
npm start            # starts on port 3000
```

### 3. Environment Variables
Edit `file1/server/.env`:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/jobportal
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d
```

## API Endpoints

| Method | Endpoint                        | Access    | Description                |
|--------|---------------------------------|-----------|----------------------------|
| POST   | `/api/auth/register`            | Public    | Register user              |
| POST   | `/api/auth/login`               | Public    | Login, returns JWT         |
| GET    | `/api/auth/me`                  | Private   | Get current user           |
| PUT    | `/api/auth/profile`             | Private   | Update profile             |
| GET    | `/api/jobs`                     | Public    | List all jobs (searchable) |
| GET    | `/api/jobs/:id`                 | Public    | Get job details            |
| POST   | `/api/jobs`                     | Recruiter | Create job                 |
| PUT    | `/api/jobs/:id`                 | Recruiter | Update job                 |
| DELETE | `/api/jobs/:id`                 | Recruiter | Delete job                 |
| POST   | `/api/applications`             | Candidate | Apply (runs match engine)  |
| GET    | `/api/applications/my`          | Candidate | My applications            |
| GET    | `/api/applications/job/:jobId`  | Recruiter | Applications for a job     |
| PUT    | `/api/applications/:id/status`  | Recruiter | Update application status  |

## Match Engine

The matching engine uses keyword extraction and weighted scoring:
- **Skills (50%)** — Direct comparison of candidate skills vs job skills
- **Requirements (30%)** — Keyword overlap between resume text and job requirements
- **Description (20%)** — General keyword overlap with job description

Candidates with a match score ≥75% are automatically shortlisted.
