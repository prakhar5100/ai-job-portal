import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { rankResumes } from '../lib/gemini';
import { Job, Application, Resume } from '../types';
import { Plus, LogOut, Briefcase, Users, X } from 'lucide-react';

export function RecruiterDashboard() {
  const { profile, signOut } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [showJobForm, setShowJobForm] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [rankedCandidates, setRankedCandidates] = useState<any[]>([]);
  const [ranking, setRanking] = useState(false);
  const [activeTab, setActiveTab] = useState<'jobs' | 'candidates'>('jobs');

  const [jobForm, setJobForm] = useState({
    title: '',
    description: '',
    required_skills: '',
    experience_required: 0,
    location: '',
    salary_range: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsData, applicationsData] = await Promise.all([
        supabase.from('jobs').select('*').order('created_at', { ascending: false }),
        supabase.from('applications').select('*, jobs(*), resumes(*)').order('created_at', { ascending: false }),
      ]);

      if (jobsData.data) setJobs(jobsData.data);
      if (applicationsData.data) setApplications(applicationsData.data as any);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    try {
      const { data, error } = await supabase.from('jobs').insert({
        recruiter_id: profile.id,
        title: jobForm.title,
        description: jobForm.description,
        required_skills: jobForm.required_skills.split(',').map((s) => s.trim()),
        experience_required: jobForm.experience_required,
        location: jobForm.location,
        salary_range: jobForm.salary_range,
        company_name: profile.company_name || 'Company',
        status: 'open',
      }).select().single();

      if (error) throw error;
      if (data) setJobs([data, ...jobs]);
      setShowJobForm(false);
      setJobForm({
        title: '',
        description: '',
        required_skills: '',
        experience_required: 0,
        location: '',
        salary_range: '',
      });
    } catch (error: any) {
      alert(error.message || 'Failed to create job');
    }
  };

  const handleRankCandidates = async (job: Job) => {
    setSelectedJob(job);
    setRanking(true);

    try {
      const jobApplications = applications.filter((app) => app.job_id === job.id);
      const resumes = jobApplications.map((app) => (app as any).resumes);

      const ranked = await rankResumes(resumes, job);
      setRankedCandidates(ranked);
    } catch (error: any) {
      alert(error.message || 'Failed to rank candidates');
    } finally {
      setRanking(false);
    }
  };

  const updateApplicationStatus = async (applicationId: string, status: string) => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({ status })
        .eq('id', applicationId);

      if (error) throw error;
      loadData();
    } catch (error: any) {
      alert(error.message || 'Failed to update application');
    }
  };

  const getJobApplications = (jobId: string) => {
    return applications.filter((app) => app.job_id === jobId);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Recruiter Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">
                {profile?.company_name} - {profile?.full_name}
              </p>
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
            My Jobs
          </button>
          <button
            onClick={() => setActiveTab('candidates')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'candidates'
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Users className="w-4 h-4" />
            All Applications
          </button>
        </div>

        {activeTab === 'jobs' && (
          <div className="space-y-4">
            <button
              onClick={() => setShowJobForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Post New Job
            </button>

            {loading ? (
              <div className="text-center py-12">Loading jobs...</div>
            ) : (
              jobs.map((job) => {
                const jobApps = getJobApplications(job.id);
                return (
                  <div key={job.id} className="bg-white rounded-lg p-6 shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-900">{job.title}</h3>
                        <p className="text-sm text-gray-600 mt-1">{job.company_name}</p>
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
                          <span>Location: {job.location}</span>
                          <span>Applications: {jobApps.length}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRankCandidates(job)}
                        disabled={jobApps.length === 0}
                        className="ml-4 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Rank Candidates
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'candidates' && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-lg">
                <p className="text-gray-600">No applications yet</p>
              </div>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="bg-white rounded-lg p-6 shadow-sm">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {(app as any).jobs?.title}
                      </h3>
                      <div className="mt-3">
                        <p className="text-sm font-medium text-gray-700">Skills:</p>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {(app as any).resumes?.skills?.map((skill: string, idx: number) => (
                            <span key={idx} className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-sm">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-4 mt-4">
                        <span className="text-sm text-gray-600">
                          Match Score: <span className="font-semibold text-blue-600">{app.match_score}%</span>
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                          app.status === 'shortlisted' ? 'bg-green-100 text-green-800' :
                          app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      <button
                        onClick={() => updateApplicationStatus(app.id, 'shortlisted')}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                      >
                        Shortlist
                      </button>
                      <button
                        onClick={() => updateApplicationStatus(app.id, 'rejected')}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {showJobForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Post New Job</h2>
              <button
                onClick={() => setShowJobForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job Title</label>
                <input
                  type="text"
                  value={jobForm.title}
                  onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Required Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={jobForm.required_skills}
                  onChange={(e) => setJobForm({ ...jobForm, required_skills: e.target.value })}
                  placeholder="JavaScript, React, Node.js"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Experience Required (years)
                  </label>
                  <input
                    type="number"
                    value={jobForm.experience_required}
                    onChange={(e) => setJobForm({ ...jobForm, experience_required: parseInt(e.target.value) })}
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Salary Range</label>
                <input
                  type="text"
                  value={jobForm.salary_range}
                  onChange={(e) => setJobForm({ ...jobForm, salary_range: e.target.value })}
                  placeholder="$80k - $120k"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Post Job
                </button>
                <button
                  type="button"
                  onClick={() => setShowJobForm(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                Ranked Candidates - {selectedJob.title}
              </h2>
              <button
                onClick={() => {
                  setSelectedJob(null);
                  setRankedCandidates([]);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {ranking ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Analyzing candidates with AI...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {rankedCandidates.map((candidate, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-lg p-6 border-2 border-gray-200">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="flex items-center justify-center w-8 h-8 bg-blue-600 text-white font-bold rounded-full">
                            {idx + 1}
                          </span>
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900">
                              Resume {candidate.resume.id.slice(0, 8)}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {candidate.resume.experience_years} years experience
                            </p>
                          </div>
                        </div>

                        <div className="mt-4">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-sm font-medium text-gray-700">Match Score:</span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-blue-600 h-2 rounded-full"
                                style={{ width: `${candidate.score}%` }}
                              />
                            </div>
                            <span className="text-sm font-semibold text-blue-600">
                              {candidate.score}%
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2">
                          {candidate.analysis.strengths && (
                            <div>
                              <p className="text-sm font-medium text-green-700">Strengths:</p>
                              <ul className="list-disc list-inside text-sm text-gray-700">
                                {candidate.analysis.strengths.map((strength: string, i: number) => (
                                  <li key={i}>{strength}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {candidate.analysis.weaknesses && (
                            <div>
                              <p className="text-sm font-medium text-red-700">Areas for Growth:</p>
                              <ul className="list-disc list-inside text-sm text-gray-700">
                                {candidate.analysis.weaknesses.map((weakness: string, i: number) => (
                                  <li key={i}>{weakness}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 mt-4">
                          {candidate.resume.skills.map((skill: string, i: number) => (
                            <span key={i} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
