import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createJob } from '../api/api';

const PostJob = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        title: '',
        company: user?.company || '',
        description: '',
        requirements: '',
        skills: '',
        location: '',
        salary: '',
        jobType: 'Full-time'
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const payload = {
                ...formData,
                requirements: formData.requirements.split('\n').map(r => r.trim()).filter(Boolean),
                skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean)
            };
            await createJob(payload);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to post job');
        }
        setLoading(false);
    };

    return (
        <div className="post-job-page">
            <div className="form-card">
                <h1>Post a New Job</h1>
                <p className="subtitle">Fill in the details to attract top talent</p>
                {error && <div className="alert alert-error">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Job Title</label>
                            <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="e.g. Senior React Developer" required />
                        </div>
                        <div className="form-group">
                            <label>Company</label>
                            <input type="text" name="company" value={formData.company} onChange={handleChange} placeholder="Company name" required />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Description</label>
                        <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Describe the role, responsibilities, and what makes it exciting..." rows="5" required />
                    </div>
                    <div className="form-group">
                        <label>Requirements (one per line)</label>
                        <textarea name="requirements" value={formData.requirements} onChange={handleChange} placeholder={"3+ years of experience in React\nStrong understanding of REST APIs\nExperience with MongoDB"} rows="4" required />
                    </div>
                    <div className="form-group">
                        <label>Skills Required (comma separated)</label>
                        <input type="text" name="skills" value={formData.skills} onChange={handleChange} placeholder="React, Node.js, MongoDB, Express" required />
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label>Location</label>
                            <input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="e.g. New York, NY or Remote" required />
                        </div>
                        <div className="form-group">
                            <label>Salary</label>
                            <input type="text" name="salary" value={formData.salary} onChange={handleChange} placeholder="e.g. $80,000 - $120,000" />
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Job Type</label>
                        <select name="jobType" value={formData.jobType} onChange={handleChange}>
                            <option value="Full-time">Full-time</option>
                            <option value="Part-time">Part-time</option>
                            <option value="Contract">Contract</option>
                            <option value="Internship">Internship</option>
                            <option value="Remote">Remote</option>
                        </select>
                    </div>
                    <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                        {loading ? 'Posting...' : 'Post Job'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default PostJob;
