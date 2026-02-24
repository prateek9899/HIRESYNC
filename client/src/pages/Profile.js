import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateProfile, uploadResume } from '../api/api';

const Profile = () => {
    const { user, setUser } = useAuth();
    const fileInputRef = useRef(null);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        skills: user?.skills?.join(', ') || '',
        resume: user?.resume || '',
        company: user?.company || '',
        bio: user?.bio || ''
    });
    const [success, setSuccess] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState('');

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            setError('Only PDF files are allowed');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError('File size must be under 5MB');
            return;
        }

        setUploading(true);
        setError('');
        setUploadSuccess('');

        try {
            const formDataUpload = new FormData();
            formDataUpload.append('resume', file);
            const res = await uploadResume(formDataUpload);
            setUser(res.data.user);
            setUploadSuccess(`✅ "${file.name}" uploaded successfully! AI extracted your resume text for matching.`);
            // Update the resume text in the form
            setFormData(prev => ({ ...prev, resume: res.data.user.resume }));
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to upload resume');
        }
        setUploading(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);
        try {
            const payload = {
                ...formData,
                skills: formData.skills ? formData.skills.split(',').map(s => s.trim()).filter(Boolean) : []
            };
            const res = await updateProfile(payload);
            setUser(res.data.user);
            setSuccess('Profile updated successfully!');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update profile');
        }
        setLoading(false);
    };

    return (
        <div className="profile-page">
            <div className="form-card">
                <h1>Your Profile</h1>
                <p className="subtitle">Keep your profile updated to improve job matches</p>

                <div className="profile-badge">
                    <div className="profile-avatar">{user?.name?.charAt(0)}</div>
                    <div>
                        <h2>{user?.name}</h2>
                        <p>{user?.email}</p>
                        <span className={`badge ${user?.role === 'recruiter' ? 'badge-purple' : 'badge-blue'}`}>{user?.role}</span>
                    </div>
                </div>

                {success && <div className="alert alert-success">{success}</div>}
                {uploadSuccess && <div className="alert alert-success">{uploadSuccess}</div>}
                {error && <div className="alert alert-error">{error}</div>}

                {/* Resume Upload Section — Candidates Only */}
                {user?.role === 'candidate' && (
                    <div className="resume-upload-section">
                        <h3>📄 Resume Upload</h3>
                        <p className="upload-description">
                            Upload your resume as a PDF. Our AI will automatically extract your skills and experience for better job matching.
                        </p>

                        {user?.resumeFileName && (
                            <div className="uploaded-resume">
                                <div className="resume-file-info">
                                    <span className="file-icon">📎</span>
                                    <div>
                                        <span className="file-name">{user.resumeFileName}</span>
                                        <span className="file-status">Uploaded & AI-processed</span>
                                    </div>
                                </div>
                                <a
                                    href={`http://localhost:5000/api/auth/resume/${user.resumeFile}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn btn-outline btn-sm"
                                >
                                    View PDF
                                </a>
                            </div>
                        )}

                        <input
                            type="file"
                            accept=".pdf"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            style={{ display: 'none' }}
                        />
                        <button
                            type="button"
                            className={`btn ${user?.resumeFileName ? 'btn-outline' : 'btn-primary'} btn-full upload-btn`}
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                        >
                            {uploading ? (
                                <><span className="spinner-small"></span> Uploading & Analyzing...</>
                            ) : user?.resumeFileName ? (
                                '🔄 Upload New Resume'
                            ) : (
                                '⬆️ Upload Resume (PDF)'
                            )}
                        </button>
                        <small className="upload-hint">PDF format only • Max 5MB</small>
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Full Name</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} required />
                    </div>

                    <div className="form-group">
                        <label>Bio</label>
                        <textarea name="bio" value={formData.bio} onChange={handleChange} placeholder="Tell us about yourself..." rows="3" />
                    </div>

                    {user?.role === 'candidate' && (
                        <>
                            <div className="form-group">
                                <label>Skills (comma separated)</label>
                                <input type="text" name="skills" value={formData.skills} onChange={handleChange} placeholder="React, Node.js, Python" />
                                <small>These skills are used by the AI matching engine</small>
                            </div>
                            <div className="form-group">
                                <label>Resume Text {user?.resumeFile && <span className="auto-extracted-badge">✨ Auto-extracted from PDF</span>}</label>
                                <textarea name="resume" value={formData.resume} onChange={handleChange} placeholder="Your resume text — auto-extracted when you upload a PDF" rows="8" />
                                <small>This text is used by the AI matching engine to find the best jobs for you</small>
                            </div>
                        </>
                    )}

                    {user?.role === 'recruiter' && (
                        <div className="form-group">
                            <label>Company</label>
                            <input type="text" name="company" value={formData.company} onChange={handleChange} placeholder="Your company name" />
                        </div>
                    )}

                    <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                        {loading ? 'Saving...' : 'Save Profile'}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Profile;
