import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getJobs, getTrendingSkills } from '../api/api';

const Jobs = () => {
    const [jobs, setJobs] = useState([]);
    const [trendingSkills, setTrendingSkills] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');

    useEffect(() => {
        loadJobs();
        loadTrending();
    }, []);

    const loadJobs = async (params = {}) => {
        setLoading(true);
        try {
            const res = await getJobs(params);
            setJobs(res.data.jobs);
        } catch (err) {
            console.error(err);
        }
        setLoading(false);
    };

    const loadTrending = async () => {
        try {
            const res = await getTrendingSkills();
            setTrendingSkills(res.data.trendingSkills);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        loadJobs({ search, location: locationFilter, jobType: typeFilter || undefined });
    };

    const clearFilters = () => {
        setSearch('');
        setLocationFilter('');
        setTypeFilter('');
        loadJobs();
    };

    return (
        <div className="jobs-page">
            <div className="jobs-header">
                <h1>Discover Opportunities</h1>
                <p>Find the perfect role that matches your skills</p>
            </div>

            <form className="search-bar" onSubmit={handleSearch}>
                <div className="search-inputs">
                    <input type="text" placeholder="Search jobs, skills, companies..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" />
                    <input type="text" placeholder="Location" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} className="search-input search-location" />
                    <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="search-select">
                        <option value="">All Types</option>
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Internship">Internship</option>
                        <option value="Remote">Remote</option>
                    </select>
                    <button type="submit" className="btn btn-primary">Search</button>
                    <button type="button" className="btn btn-outline" onClick={clearFilters}>Clear</button>
                </div>
            </form>

            <div className="jobs-content-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '30px', marginTop: '30px' }}>
                <div className="main-jobs-column">
                    {loading ? (
                        <div className="loading-screen"><div className="spinner"></div></div>
                    ) : jobs.length === 0 ? (
                        <div className="empty-state">
                            <h3>No jobs found</h3>
                            <p>Try adjusting your search filters</p>
                        </div>
                    ) : (
                        <div className="jobs-grid">
                            {jobs.map((job) => (
                                <Link to={`/jobs/${job._id}`} key={job._id} className="job-card">
                                    <div className="job-card-header">
                                        <div className="company-avatar">{job.company.charAt(0)}</div>
                                        <div>
                                            <h3 className="job-title">{job.title}</h3>
                                            <p className="job-company">{job.company}</p>
                                        </div>
                                    </div>
                                    <div className="job-card-body">
                                        <p className="job-description">{job.description.substring(0, 120)}...</p>
                                        <div className="job-skills">
                                            {job.skills.slice(0, 4).map((skill, i) => (
                                                <span key={i} className="skill-tag">{skill}</span>
                                            ))}
                                            {job.skills.length > 4 && <span className="skill-tag">+{job.skills.length - 4}</span>}
                                        </div>
                                    </div>
                                    <div className="job-card-footer">
                                        <span className="job-location">📍 {job.location}</span>
                                        <span className="job-type">{job.jobType}</span>
                                        <span className="job-salary">💰 {job.salary}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                <aside className="market-trends-sidebar">
                    <div className="trending-card" style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', position: 'sticky', top: '20px' }}>
                        <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.1rem' }}>
                            🔥 Market Trends
                        </h3>
                        <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '20px' }}>
                            Most demanded skills based on current job postings.
                        </p>
                        <div className="trending-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {trendingSkills.length > 0 ? trendingSkills.map((skill, i) => (
                                <div key={i} className="trending-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.9rem', color: '#cbd5e1' }}>{skill.name}</span>
                                    <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '20px', background: 'rgba(139, 92, 246, 0.2)', color: '#a78bfa', fontWeight: 'bold' }}>
                                        {skill.count} jobs
                                    </span>
                                </div>
                            )) : (
                                <p style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic' }}>Calculating trends...</p>
                            )}
                        </div>
                        <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <p style={{ fontSize: '0.8rem', color: '#3b82f6', cursor: 'pointer', fontWeight: '500' }}>
                                View full career report →
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default Jobs;
