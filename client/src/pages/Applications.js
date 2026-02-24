import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyApplications } from '../api/api';

const Applications = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        loadApplications();
    }, []);

    const loadApplications = async () => {
        try {
            const res = await getMyApplications();
            // Filter out invitations — they are shown separately on the Dashboard
            setApplications(res.data.applications.filter(a => a.status !== 'invited'));
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const filtered = filter === 'all' ? applications : applications.filter(a => a.status === filter);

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

    return (
        <div className="applications-page">
            <div className="page-header">
                <h1>My Applications</h1>
                <p>Track the status of all your job applications</p>
            </div>

            <div className="filter-tabs">
                {['all', 'applied', 'reviewed', 'shortlisted', 'rejected', 'hired'].map(f => (
                    <button
                        key={f}
                        className={`filter-tab ${filter === f ? 'active' : ''}`}
                        onClick={() => setFilter(f)}
                    >
                        {f.charAt(0).toUpperCase() + f.slice(1)} {f === 'all' ? `(${applications.length})` : `(${applications.filter(a => a.status === f).length})`}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="empty-state">
                    <h3>No applications {filter !== 'all' ? `with status "${filter}"` : 'yet'}</h3>
                    <Link to="/jobs" className="btn btn-primary">Browse Jobs</Link>
                </div>
            ) : (
                <div className="applications-grid">
                    {filtered.map((app) => (
                        <div key={app._id} className="application-card">
                            <div className="app-card-header">
                                <div>
                                    <h3>{app.job?.title || 'Job'}</h3>
                                    <p>{app.job?.company} • {app.job?.location}</p>
                                </div>
                                {getStatusBadge(app.status)}
                            </div>
                            <div className="app-card-body">
                                <div className="app-score">
                                    <div className="score-ring" style={{ borderColor: getScoreColor(app.matchScore) }}>
                                        <span>{app.matchScore}%</span>
                                    </div>
                                    <span className="score-text">Match Score</span>
                                </div>
                                <div className="app-details">
                                    <p><strong>Type:</strong> {app.job?.jobType}</p>
                                    <p><strong>Salary:</strong> {app.job?.salary}</p>
                                    <p><strong>Applied:</strong> {new Date(app.appliedAt).toLocaleDateString()}</p>
                                </div>
                            </div>
                            <Link to={`/jobs/${app.job?._id}`} className="btn btn-outline btn-sm btn-full">View Job</Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default Applications;
