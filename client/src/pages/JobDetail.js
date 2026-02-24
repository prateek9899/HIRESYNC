import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getJob, applyToJob, getJobApplications, updateApplicationStatus, deleteJob, getTopCandidates, getUserProfile, downloadResume, inviteCandidate } from '../api/api';
import CandidateModal from '../components/CandidateModal';
import InviteModal from '../components/InviteModal';

const JobDetail = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [job, setJob] = useState(null);
    const [applications, setApplications] = useState([]);
    const [topCandidates, setTopCandidates] = useState([]); // AI Recommendations
    const [loading, setLoading] = useState(true);
    const [applying, setApplying] = useState(false);
    const [applied, setApplied] = useState(false);
    const [matchResult, setMatchResult] = useState(null);
    const [resumeText, setResumeText] = useState('');
    const [coverLetter, setCoverLetter] = useState('');
    const [showApplyForm, setShowApplyForm] = useState(false);
    const [activeTab, setActiveTab] = useState('applications'); // 'applications' or 'recommendations'
    const [selectedCandidate, setSelectedCandidate] = useState(null); // For modal
    const [inviteCandidateData, setInviteCandidateData] = useState(null); // For invite modal

    useEffect(() => {
        loadJob();
    }, [id]);

    const loadJob = async () => {
        try {
            const res = await getJob(id);
            setJob(res.data.job);

            if (user?.role === 'recruiter') {
                try {
                    // Fetch actual applications
                    const appRes = await getJobApplications(id);
                    setApplications(appRes.data.applications);

                    // Fetch AI Top Candidates (Auto-Filter)
                    const topRes = await getTopCandidates(id);
                    setTopCandidates(topRes.data.candidates);
                } catch (e) { }
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const handleApply = async (e) => {
        e.preventDefault();
        setApplying(true);
        try {
            const res = await applyToJob({
                jobId: id,
                resumeText: resumeText || user?.resume || '',
                coverLetter
            });
            setApplied(true);
            setMatchResult(res.data.matchResult);
            setShowApplyForm(false);
        } catch (err) {
            alert(err.response?.data?.message || 'Failed to apply');
        }
        setApplying(false);
    };

    const handleStatusChange = async (appId, status) => {
        try {
            await updateApplicationStatus(appId, status);
            loadJob();
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Are you sure you want to delete this job?')) {
            try {
                await deleteJob(id);
                navigate('/dashboard');
            } catch (err) {
                alert('Failed to delete job');
            }
        }
    };

    const handleViewProfile = async (candidateId) => {
        try {
            const res = await getUserProfile(candidateId);
            setSelectedCandidate(res.data.user);
        } catch (err) {
            alert('Failed to fetch candidate profile');
        }
    };

    const handleInviteClick = (candidate) => {
        setInviteCandidateData(candidate);
    };

    const handleSendInvite = async (candidateId, message) => {
        try {
            await inviteCandidate({ jobId: id, candidateId, message });
            alert('Invitation sent successfully!');
            setInviteCandidateData(null);
            loadJob(); // Refresh to update status
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || 'Failed to send invitation.');
        }
    };

    const handleDownloadResume = async (filename, originalName) => {
        if (!filename) return;
        try {
            const response = await downloadResume(filename);
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', originalName || 'resume.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download resume.');
        }
    };

    const getStatusBadge = (status) => {
        const colors = { applied: 'badge-blue', reviewed: 'badge-yellow', shortlisted: 'badge-green', rejected: 'badge-red', hired: 'badge-purple' };
        return <span className={`badge ${colors[status] || ''}`}>{status}</span>;
    };

    const getScoreColor = (score) => {
        if (score >= 75) return '#10b981';
        if (score >= 50) return '#f59e0b';
        return '#ef4444';
    };

    if (loading) return <div className="loading-screen"><div className="spinner"></div></div>;
    if (!job) return <div className="empty-state"><h3>Job not found</h3></div>;

    return (
        <div className="job-detail-page">
            <div className="job-detail-card">
                <div className="job-detail-header">
                    <div className="company-avatar large">{job.company.charAt(0)}</div>
                    <div>
                        <h1>{job.title}</h1>
                        <p className="job-company">{job.company} • {job.location}</p>
                        <div className="job-meta-tags">
                            <span className="meta-tag">{job.jobType}</span>
                            <span className="meta-tag">💰 {job.salary}</span>
                        </div>
                    </div>
                    {user?.role === 'recruiter' && job.postedBy?._id === user?.id && (
                        <button onClick={handleDelete} className="btn btn-danger btn-sm">Delete Job</button>
                    )}
                </div>

                <div className="job-detail-body">
                    <section>
                        <h2>Description</h2>
                        <p>{job.description}</p>
                    </section>
                    <section>
                        <h2>Requirements</h2>
                        <ul className="requirements-list">
                            {job.requirements.map((req, i) => (
                                <li key={i}>{req}</li>
                            ))}
                        </ul>
                    </section>
                    <section>
                        <h2>Skills Required</h2>
                        <div className="job-skills">
                            {job.skills.map((skill, i) => (
                                <span key={i} className="skill-tag">{skill}</span>
                            ))}
                        </div>
                    </section>
                </div>

                {/* Candidate Apply Section */}
                {user?.role === 'candidate' && !applied && (
                    <div className="apply-section">
                        {!showApplyForm ? (
                            <button onClick={() => setShowApplyForm(true)} className="btn btn-primary btn-lg">Apply Now</button>
                        ) : (
                            <form onSubmit={handleApply} className="apply-form">
                                <h3>Apply for this Position</h3>
                                <div className="form-group">
                                    <label>Resume Text (paste your resume or key highlights)</label>
                                    <textarea value={resumeText} onChange={(e) => setResumeText(e.target.value)} placeholder="Paste your resume content or key experience highlights here..." rows="6" required />
                                </div>
                                <div className="form-group">
                                    <label>Cover Letter (optional)</label>
                                    <textarea value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Why are you a great fit for this role?" rows="4" />
                                </div>
                                <div className="apply-actions">
                                    <button type="submit" className="btn btn-primary" disabled={applying}>{applying ? 'Submitting...' : 'Submit Application'}</button>
                                    <button type="button" className="btn btn-outline" onClick={() => setShowApplyForm(false)}>Cancel</button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* Match Result */}
                {applied && matchResult && (
                    <div className="match-result-card">
                        <h3>🎯 Application Submitted!</h3>
                        <div className="match-score-display">
                            <div className="score-circle" style={{ borderColor: getScoreColor(matchResult.totalScore) }}>
                                <span className="score-value">{matchResult.totalScore}%</span>
                                <span className="score-label">Match</span>
                            </div>
                            <div className="score-breakdown">
                                <div className="breakdown-item">
                                    <span>Skills Match</span>
                                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${matchResult.breakdown.skillsScore}%`, background: '#8b5cf6' }}></div></div>
                                    <span>{matchResult.breakdown.skillsScore}%</span>
                                </div>
                                <div className="breakdown-item">
                                    <span>Requirements</span>
                                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${matchResult.breakdown.requirementsScore}%`, background: '#06b6d4' }}></div></div>
                                    <span>{matchResult.breakdown.requirementsScore}%</span>
                                </div>
                                <div className="breakdown-item">
                                    <span>Description</span>
                                    <div className="progress-bar"><div className="progress-fill" style={{ width: `${matchResult.breakdown.descriptionScore}%`, background: '#f59e0b' }}></div></div>
                                    <span>{matchResult.breakdown.descriptionScore}%</span>
                                </div>
                            </div>
                        </div>

                        {/* ATS Feedback Section */}
                        {matchResult.feedback && (
                            <div className="ats-feedback-section" style={{ marginTop: '24px', padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                                    ✨ Resume ATS Optimizer Tips
                                </h4>

                                {matchResult.feedback.missingSkills?.length > 0 && (
                                    <div style={{ marginBottom: '16px' }}>
                                        <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '8px' }}>Missing key skills from your profile:</p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                            {matchResult.feedback.missingSkills.map((skill, i) => (
                                                <span key={i} className="skill-tag" style={{ border: '1px dashed #ef4444', background: 'rgba(239, 68, 68, 0.1)' }}>
                                                    + {skill}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {matchResult.feedback.missingKeywords?.length > 0 && (
                                    <div>
                                        <p style={{ fontSize: '0.9rem', color: '#94a3b8', marginBottom: '8px' }}>Add these keywords to your resume to increase visibility:</p>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                            {matchResult.feedback.missingKeywords.map((word, i) => (
                                                <span key={i} style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '4px', background: 'rgba(255,255,255,0.1)', color: '#cbd5e1' }}>
                                                    {word}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {matchResult.totalScore >= 75 && (
                            <div className="auto-shortlisted" style={{ marginTop: '20px' }}>⭐ You've been auto-shortlisted based on your strong match!</div>
                        )}
                    </div>
                )}

                {/* Recruiter Dashboard View */}
                {user?.role === 'recruiter' && (
                    <div className="applications-section">
                        <div className="filter-tabs" style={{ marginBottom: '24px' }}>
                            <button
                                className={`filter-tab ${activeTab === 'applications' ? 'active' : ''}`}
                                onClick={() => setActiveTab('applications')}
                            >
                                Applications ({applications.length})
                            </button>
                            <button
                                className={`filter-tab ${activeTab === 'recommendations' ? 'active' : ''}`}
                                onClick={() => setActiveTab('recommendations')}
                            >
                                🤖 AI Recommendations ({topCandidates.length})
                            </button>
                        </div>

                        {/* Regular Applications List */}
                        {activeTab === 'applications' && (
                            <div className="applications-list">
                                {applications.length === 0 ? <p className="text-muted">No applications yet.</p> : applications.map((app) => (
                                    <div key={app._id} className="application-item">
                                        <div className="applicant-info">
                                            <h4>{app.candidate?.name}</h4>
                                            <div className="applicant-skills">
                                                {app.candidate?.skills?.slice(0, 5).map((s, i) => (
                                                    <span key={i} className="skill-tag small">{s}</span>
                                                ))}
                                            </div>
                                            {app.candidate?.resumeFileName && (
                                                <button
                                                    className="btn-link resume-link"
                                                    onClick={() => handleDownloadResume(app.candidate.resumeFile, app.candidate.resumeFileName)}
                                                >
                                                    📎 Download Resume
                                                </button>
                                            )}
                                            <button
                                                className="btn btn-sm btn-outline"
                                                style={{ marginTop: '8px' }}
                                                onClick={() => handleViewProfile(app.candidate?._id)}
                                            >
                                                👁️ View Profile
                                            </button>
                                        </div>
                                        <div className="application-meta">
                                            <div className="match-badge" style={{ background: getScoreColor(app.matchScore) }}>
                                                {app.matchScore}% match
                                            </div>
                                            {getStatusBadge(app.status)}
                                            <div className="status-actions">
                                                <select value={app.status} onChange={(e) => handleStatusChange(app._id, e.target.value)} className="status-select">
                                                    <option value="applied">Applied</option>
                                                    <option value="reviewed">Reviewed</option>
                                                    <option value="shortlisted">Shortlisted</option>
                                                    <option value="rejected">Rejected</option>
                                                    <option value="hired">Hired</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* AI Recommendations List */}
                        {activeTab === 'recommendations' && (
                            <div className="applications-list">
                                <div className="ai-notice">
                                    ✨ These candidates haven't applied yet, but our AI identified them as top matches from our database.
                                </div>
                                {topCandidates.length === 0 ? <p className="text-muted">No matching candidates found.</p> : topCandidates.map((candidate) => (
                                    <div key={candidate._id} className="application-item recommendation-item">
                                        <div className="applicant-info">
                                            <h4>{candidate.name}</h4>
                                            <p>{candidate.email}</p>
                                            <div className="applicant-skills">
                                                {candidate.skills?.slice(0, 5).map((s, i) => (
                                                    <span key={i} className="skill-tag small">{s}</span>
                                                ))}
                                            </div>
                                            {candidate.resumeFileName && (
                                                <button
                                                    className="btn-link resume-link"
                                                    onClick={() => handleDownloadResume(candidate.resumeFile, candidate.resumeFileName)}
                                                >
                                                    📎 Download Resume
                                                </button>
                                            )}
                                            <button
                                                className="btn btn-sm btn-outline"
                                                style={{ marginTop: '8px' }}
                                                onClick={() => handleViewProfile(candidate._id)}
                                            >
                                                👁️ View Profile
                                            </button>
                                        </div>
                                        <div className="application-meta">
                                            <div className="match-badge" style={{ background: getScoreColor(candidate.matchScore) }}>
                                                {candidate.matchScore}% match
                                            </div>
                                            {candidate.status === 'invited' ? (
                                                <span className="badge badge-blue">Invited</span>
                                            ) : candidate.status ? (
                                                <span className="badge badge-green">Applied</span>
                                            ) : (
                                                <button
                                                    className="btn btn-sm btn-outline"
                                                    onClick={() => handleInviteClick(candidate)}
                                                >
                                                    Invite to Apply
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Candidate Profile Modal */}
            {selectedCandidate && (
                <CandidateModal kanban={false} candidate={selectedCandidate} onClose={() => setSelectedCandidate(null)} />
            )}

            {/* Invite Modal */}
            {inviteCandidateData && (
                <InviteModal
                    candidate={inviteCandidateData}
                    onClose={() => setInviteCandidateData(null)}
                    onInvite={handleSendInvite}
                />
            )}
        </div>
    );
};

export default JobDetail;
