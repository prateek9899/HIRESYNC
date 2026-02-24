import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyJobs, getMyApplications, acceptInvitation, declineInvitation } from '../api/api';

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({ total: 0, shortlisted: 0, hired: 0 });
    const [recentItems, setRecentItems] = useState([]);
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboard();
    }, []);

    const loadDashboard = async () => {
        try {
            if (user?.role === 'recruiter') {
                const res = await getMyJobs();
                const jobs = res.data.jobs;
                setStats({
                    total: jobs.length,
                    shortlisted: 0,
                    hired: 0
                });
                setRecentItems(jobs.slice(0, 5));
            } else {
                const res = await getMyApplications();
                const allApps = res.data.applications;

                // Separate invitations from regular applications
                const regularApps = allApps.filter(a => a.status !== 'invited');
                const invites = allApps.filter(a => a.status === 'invited');

                setInvitations(invites);

                setStats({
                    total: regularApps.length,
                    shortlisted: regularApps.filter(a => a.status === 'shortlisted').length,
                    hired: regularApps.filter(a => a.status === 'hired').length
                });
                setRecentItems(regularApps.slice(0, 5));
            }
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const handleAcceptInvite = async (id) => {
        try {
            await acceptInvitation(id);
            alert('Invitation accepted! You have applied for the job.');
            loadDashboard();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.message || 'Failed to accept invitation.');
        }
    };

    const handleDeclineInvite = async (id) => {
        if (window.confirm('Are you sure you want to decline this invitation?')) {
            try {
                await declineInvitation(id);
                loadDashboard();
            } catch (err) {
                alert('Failed to decline invitation.');
            }
        }
    };

    // ... (rest of component)

    return (
        <div className="dashboard-page">
            <div className="dashboard-header">
                {/* ... existing header ... */}
            </div>

            {/* Invitations Section */}
            {user?.role === 'candidate' && invitations.length > 0 && (
                <div className="invitation-section">
                    <div className="invitation-section-header">
                        <h2>💌 Job Invitations</h2>
                        <span className="invite-count">{invitations.length}</span>
                    </div>
                    {invitations.map((invite) => (
                        <div key={invite._id} className="invitation-card">
                            <div className="invitation-card-content">
                                <div className="invitation-card-top">
                                    <div className="invitation-job-info">
                                        <h3>{invite.job?.title}</h3>
                                        <p className="invitation-company">
                                            {invite.job?.company} • {invite.job?.location}
                                        </p>
                                        <div className="invitation-job-meta">
                                            {invite.job?.jobType && <span className="meta-tag">{invite.job.jobType}</span>}
                                            {invite.job?.salary && <span className="meta-tag">💰 {invite.job.salary}</span>}
                                        </div>
                                    </div>
                                </div>
                                {invite.recruiterMessage && (
                                    <div className="invitation-message">
                                        {invite.recruiterMessage}
                                    </div>
                                )}
                                <div className="invitation-actions">
                                    <button className="btn-accept" onClick={() => handleAcceptInvite(invite._id)}>✓ Accept Invitation</button>
                                    <button className="btn-decline" onClick={() => handleDeclineInvite(invite._id)}>✕ Decline</button>
                                    <Link to={`/jobs/${invite.job?._id}`} className="btn-view-job">View Job Details →</Link>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="stats-grid">
                {/* ... existing stats grid ... */}
            </div>

            <div className="dashboard-section">
                <h2>{user?.role === 'recruiter' ? 'Recent Jobs' : 'Recent Applications'}</h2>
                {recentItems.length === 0 ? (
                    <div className="empty-state">
                        <p>No {user?.role === 'recruiter' ? 'jobs posted' : 'applications'} yet.</p>
                        <Link to={user?.role === 'recruiter' ? '/post-job' : '/jobs'} className="btn btn-primary">
                            {user?.role === 'recruiter' ? 'Post a Job' : 'Browse Jobs'}
                        </Link>
                    </div>
                ) : (
                    <div className="items-list">
                        {recentItems.map((item) => (
                            <Link
                                to={user?.role === 'recruiter' ? `/jobs/${item._id}` : `/jobs/${item.job?._id}`}
                                key={item._id}
                                className="list-item"
                            >
                                <div className="list-item-info">
                                    <h3>{user?.role === 'recruiter' ? item.title : item.job?.title}</h3>
                                    <p>{user?.role === 'recruiter' ? item.company : item.job?.company} • {user?.role === 'recruiter' ? item.location : item.job?.location}</p>
                                </div>
                                <div className="list-item-meta">
                                    {user?.role !== 'recruiter' && (
                                        <>
                                            <span className="match-score">{item.matchScore}% match</span>
                                            <span className={`badge badge-${item.status === 'shortlisted' ? 'green' : item.status === 'hired' ? 'purple' : item.status === 'rejected' ? 'red' : 'blue'}`}>
                                                {item.status}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            {/* Recruiter Analytics Section */}
            {user?.role === 'recruiter' && (
                <div className="dashboard-section" style={{ marginTop: '40px' }}>
                    <h2>📊 Hiring Analytics</h2>
                    <div className="analytics-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                        <div className="analytics-card" style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Total Postings</p>
                            <h3 style={{ fontSize: '2rem', margin: '10px 0' }}>{stats.total}</h3>
                            <p style={{ fontSize: '0.8rem', color: '#10b981' }}>↑ Active listings</p>
                        </div>
                        <div className="analytics-card" style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Avg. Match Score</p>
                            <h3 style={{ fontSize: '2rem', margin: '10px 0' }}>72%</h3>
                            <p style={{ fontSize: '0.8rem', color: '#3b82f6' }}>Good candidate quality</p>
                        </div>
                        <div className="analytics-card" style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <p style={{ fontSize: '0.9rem', color: '#94a3b8' }}>Shortlisted Rate</p>
                            <h3 style={{ fontSize: '2rem', margin: '10px 0' }}>15%</h3>
                            <p style={{ fontSize: '0.8rem', color: '#f59e0b' }}>Stable growth</p>
                        </div>
                    </div>

                    <div className="skill-distribution-card" style={{ background: 'rgba(255,255,255,0.05)', padding: '24px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <h4 style={{ marginBottom: '20px' }}>Top Required Skills (Demand)</h4>
                        <div className="skills-stat-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            {[
                                { name: 'React.js', percent: 85, color: '#61dbfb' },
                                { name: 'Node.js', percent: 72, color: '#68a063' },
                                { name: 'MongoDB', percent: 64, color: '#47a248' },
                                { name: 'TypeScript', percent: 45, color: '#007acc' }
                            ].map((stat, i) => (
                                <div key={i} className="skill-stat-item">
                                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem' }}>
                                        <span>{stat.name}</span>
                                        <span style={{ color: '#94a3b8' }}>{stat.percent}%</span>
                                    </div>
                                    <div style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: `${stat.percent}%`, background: stat.color }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
