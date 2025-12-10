import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { parseResume, calculateJobMatch } from '../lib/gemini';
import { Job, Resume, Application } from '../types';
import { Upload, Briefcase, LogOut, FileText, TrendingUp } from 'lucide-react';

export function StudentDashboard() {
  const { profile, signOut } = useAuth();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState<'jobs' | 'resumes' | 'applications'>('jobs');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [resumesData, jobsData, applicationsData] = await Promise.all([
        supabase.from('resumes').select('*').order('created_at', { ascending: false }),
        supabase.from('jobs').select('*').eq('status', 'open').order('created_at', { ascending: false }),
        supabase.from('applications').select('*, jobs(*), resumes(*)').order('created_at', { ascending: false }),
      ]);

      if (resumesData.data) setResumes(resumesData.data);
      if (jobsData.data) setJobs(jobsData.data);
      if (applicationsData.data) setApplications(applicationsData.data as any);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;

        const parsedData = await parseResume(text);

        const { data, error } = await supabase.from('resumes').insert({
          student_id: profile.id,
          file_url: `resume_${Date.now()}.txt`,
          file_name: file.name,
          parsed_data: parsedData,
          skills: parsedData.skills || [],
          experience_years: parsedData.experience_years || 0,
          education: parsedData.education?.[0]?.degree || '',
        }).select().single();

        if (error) throw error;
        if (data) setResumes([data, ...resumes]);
      };
      reader.readAsText(file);
    } catch (error: any) {
      alert(error.message || 'Failed to upload resume');
    } finally {
      setUploading(false);
    }
  };

  const handleApplyJob = async (job: Job) => {
    if (!profile || resumes.length === 0) {
      alert('Please upload a resume first');
      return;
    }

    const latestResume = resumes[0];

    try {
      const match = await calculateJobMatch(latestResume, job);

      const { error } = await supabase.from('applications').insert({
        job_id: job.id,
        student_id: profile.id,
        resume_id: latestResume.id,
        match_score: match.score,
        match_analysis: match.analysis,
      });

      if (error) throw error;
      alert('Application submitted successfully!');
      loadData();
    } catch (error: any) {
      alert(error.message || 'Failed to apply for job');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Student Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Welcome, {profile?.full_name}</p>
            </div>
            <button
              onClick={signOut}
              className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('jobs')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'jobs'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            Browse Jobs
          </button>
          <button
            onClick={() => setActiveTab('resumes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'resumes'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            My Resumes
          </button>
          <button
            onClick={() => setActiveTab('applications')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'applications'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            My Applications
          </button>
        </div>

        {activeTab === 'jobs' && (
          <div className="space-y-4">
            {loading ? (
              <div className="text-center py-12">Loading jobs...</div>
            ) : jobs.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <p className="text-gray-600">No jobs available</p>
              </div>
            ) : (
              jobs.map((job) => (
                <div key={job.id} className="bg-white rounded-lg p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900">{job.title}</h3>
                      <p className="text-gray-600 mt-1">{job.company_name}</p>
                      <p className="text-sm text-gray-500 mt-1">{job.location}</p>
                      <p className="text-gray-700 mt-3">{job.description}</p>
                      <div className="flex flex-wrap gap-2 mt-4">
                        {job.required_skills.map((skill, idx) => (
                          <span key={idx} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                            {skill}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-4 mt-3 text-sm text-gray-600">
                        <span>Experience: {job.experience_required}+ years</span>
                        <span>Salary: {job.salary_range}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleApplyJob(job)}
                      className="ml-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'resumes' && (
          <div className="space-y-4">
            <div className="bg-white rounded-lg p-6 shadow-sm">
              <label className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors cursor-pointer">
                <Upload className="w-5 h-5" />
                {uploading ? 'Uploading...' : 'Upload Resume (Text File)'}
                <input
                  type="file"
                  accept=".txt"
                  onChange={handleResumeUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>

{resumes.map((resume) => (
  <div key={resume.id} className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
    
    {/* Header: Name and Years of Experience */}
    <div className="flex justify-between items-start mb-4">
      <div>
        <h3 className="text-xl font-bold text-gray-900">{resume.file_name}</h3>
        <p className="text-sm text-gray-500 mt-1">
          Uploaded on {new Date(resume.created_at).toLocaleDateString()}
        </p>
      </div>
      <span className="bg-blue-100 text-blue-800 text-sm font-medium px-3 py-1 rounded-full">
        {resume.experience_years} Years Exp.
      </span>
    </div>

    {/* Summary Section */}
    {resume.parsed_data.summary && (
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-2">Professional Summary</h4>
        <p className="text-gray-600 text-sm leading-relaxed">
          {resume.parsed_data.summary}
        </p>
      </div>
    )}

    {/* Skills Section */}
    <div className="mb-6">
      <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Skills</h4>
      <div className="flex flex-wrap gap-2">
        {resume.skills.map((skill, idx) => (
          <span key={idx} className="px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-sm">
            {skill}
          </span>
        ))}
      </div>
    </div>

    {/* Experience Section */}
    {resume.parsed_data.experience && resume.parsed_data.experience.length > 0 && (
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Experience</h4>
        <div className="space-y-4">
          {resume.parsed_data.experience.map((exp: any, idx: number) => (
            <div key={idx} className="border-l-2 border-gray-200 pl-4 pb-2">
              <h5 className="font-medium text-gray-900">{exp.title}</h5>
              <div className="flex justify-between text-sm text-gray-500 mb-2">
                <span>{exp.company}</span>
                <span>{exp.duration}</span>
              </div>
              <p className="text-sm text-gray-600 whitespace-pre-line">
                {Array.isArray(exp.responsibilities) 
                  ? exp.responsibilities.join(' • ') 
                  : exp.responsibilities}
              </p>
            </div>
          ))}
        </div>
      </div>
    )}

    {/* Education Section */}
    {resume.parsed_data.education && resume.parsed_data.education.length > 0 && (
      <div>
        <h4 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">Education</h4>
        <div className="grid grid-cols-1 gap-3">
          {resume.parsed_data.education.map((edu: any, idx: number) => (
            <div key={idx} className="bg-gray-50 p-3 rounded-lg">
              <h5 className="font-medium text-gray-900">{edu.degree}</h5>
              <div className="flex justify-between text-sm text-gray-500">
                <span>{edu.institution}</span>
                <span>{edu.year}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}
  </div>
))}
          </div>
        )}

        {activeTab === 'applications' && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <p className="text-gray-600">No applications yet</p>
              </div>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="bg-white rounded-lg p-6 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {(app as any).jobs?.title}
                      </h3>
                      <p className="text-gray-600 mt-1">{(app as any).jobs?.company_name}</p>
                      <div className="flex items-center gap-4 mt-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          app.status === 'shortlisted' ? 'bg-green-100 text-green-800' :
                          app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                        <span className="text-sm text-gray-600">
                          Match Score: {app.match_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
