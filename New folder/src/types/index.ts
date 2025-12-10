export type UserRole = 'recruiter' | 'student';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company_name?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  student_id: string;
  file_url: string;
  file_name: string;
  parsed_data: {
    summary?: string;
    skills?: string[];
    experience?: any[];
    education?: any[];
    [key: string]: any;
  };
  skills: string[];
  experience_years: number;
  education: string;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  recruiter_id: string;
  title: string;
  description: string;
  required_skills: string[];
  experience_required: number;
  location: string;
  salary_range: string;
  company_name: string;
  status: 'open' | 'closed';
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: string;
  job_id: string;
  student_id: string;
  resume_id: string;
  match_score: number;
  match_analysis: {
    strengths?: string[];
    weaknesses?: string[];
    overall?: string;
    [key: string]: any;
  };
  status: 'pending' | 'reviewed' | 'shortlisted' | 'rejected';
  created_at: string;
  updated_at: string;
}
