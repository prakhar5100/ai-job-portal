# AI-Powered Job Portal

A modern job portal featuring AI-powered resume parsing, job matching, and candidate ranking using Google's Gemini API.

## Features

### For Students
- **Resume Upload & AI Parsing**: Upload resumes (text files) and let AI extract skills, experience, and education
- **Smart Job Matching**: Browse available jobs and apply with AI-calculated match scores
- **Application Tracking**: Monitor your applications and see match scores

### For Recruiters
- **Job Posting**: Create and manage job postings with detailed requirements
- **AI-Powered Candidate Ranking**: Automatically rank applicants based on job requirements
- **Application Management**: Review, shortlist, or reject candidates
- **Match Analytics**: Get AI-generated insights on candidate strengths and weaknesses

## Technology Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Supabase (PostgreSQL, Authentication, Storage)
- **AI**: Google Gemini API for resume parsing and matching
- **Build Tool**: Vite

## Setup Instructions

### 1. Configure Gemini API

Add your Gemini API key to the `.env` file:

```
VITE_GEMINI_API_KEY=your_actual_gemini_api_key_here
```

Get your API key from: https://makersuite.google.com/app/apikey

### 2. Database

The database is already configured with Supabase. The schema includes:
- **profiles**: User profiles with role (student/recruiter)
- **resumes**: Student resumes with AI-parsed data
- **jobs**: Job postings by recruiters
- **applications**: Job applications with match scores

### 3. Start Development

The application will automatically start in development mode.

## How to Use

### As a Student

1. **Sign Up**: Choose "Student" role during registration
2. **Upload Resume**: Go to "My Resumes" and upload a text file
3. **Browse Jobs**: View available positions with detailed requirements
4. **Apply**: Click "Apply" on jobs - AI will calculate your match score
5. **Track Applications**: Monitor application status and match scores

### As a Recruiter

1. **Sign Up**: Choose "Recruiter" role and enter company name
2. **Post Jobs**: Click "Post New Job" with requirements and skills
3. **View Applications**: See all candidates who applied to your jobs
4. **Rank Candidates**: Use AI to rank applicants by match quality
5. **Manage Applications**: Shortlist or reject candidates

## AI Features

### Resume Parsing
Automatically extracts:
- Professional summary
- Technical and soft skills
- Work experience with details
- Education background
- Years of experience

### Job Matching
AI analyzes:
- Skills alignment
- Experience level match
- Education requirements
- Overall fit (0-100 score)

### Candidate Ranking
Provides:
- Ranked list of applicants
- Match percentage for each candidate
- Strengths and weaknesses analysis
- Detailed recommendations

## Resume Format

For best results, upload resumes as plain text files (.txt) with:
- Clear sections for Experience, Skills, Education
- Professional summary at the top
- Bullet points for responsibilities
- Specific skills and technologies

## Security

- Row Level Security (RLS) enabled on all tables
- Students can only view their own data
- Recruiters can only manage their own jobs
- Secure authentication via Supabase

## Project Structure

```
src/
├── components/
│   ├── AuthForm.tsx          # Login/Register UI
│   ├── StudentDashboard.tsx  # Student interface
│   └── RecruiterDashboard.tsx # Recruiter interface
├── contexts/
│   └── AuthContext.tsx       # Authentication state
├── lib/
│   ├── supabase.ts          # Supabase client
│   └── gemini.ts            # AI functions
└── types/
    └── index.ts             # TypeScript types
```

## Notes

- This is a prototype demonstrating AI-powered recruitment
- Resume uploads use text files for simplicity
- Match scores are AI-generated and may vary
- All data is stored securely in Supabase
