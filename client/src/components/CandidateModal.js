import React, { useState } from 'react';
import { downloadResume } from '../api/api';

const CandidateModal = ({ candidate, onClose }) => {
    const [downloading, setDownloading] = useState(false);

    if (!candidate) return null;

    const handleDownload = async () => {
        if (!candidate.resumeFile) return;
        setDownloading(true);
        try {
            const response = await downloadResume(candidate.resumeFile);
            // Create a Blob from the response data
            const blob = new Blob([response.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', candidate.resumeFileName || 'resume.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download resume. Please try again.');
        }
        setDownloading(false);
    };

    const handleContact = () => {
        if (candidate.email) {
            const link = document.createElement('a');
            link.href = `mailto:${candidate.email}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } else {
            alert('No email address available for this candidate.');
        }
    };

    const handleCopyEmail = () => {
        if (candidate.email) {
            navigator.clipboard.writeText(candidate.email);
            alert('Email copied to clipboard!');
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content profile-modal" onClick={e => e.stopPropagation()}>
                <button className="close-btn" onClick={onClose}>&times;</button>

                <div className="modal-header">
                    <div className="profile-avatar large">{candidate.name.charAt(0)}</div>
                    <div>
                        <h2>{candidate.name}</h2>
                        {candidate.email && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <a href={`mailto:${candidate.email}`} className="email-link">{candidate.email}</a>
                                <button
                                    onClick={handleCopyEmail}
                                    className="btn btn-sm btn-outline"
                                    style={{ padding: '2px 8px', fontSize: '0.8rem' }}
                                    title="Copy Email"
                                >
                                    📋
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="modal-body">
                    {candidate.bio && (
                        <div className="modal-section">
                            <h3>About</h3>
                            <p>{candidate.bio}</p>
                        </div>
                    )}

                    <div className="modal-section">
                        <h3>Skills</h3>
                        <div className="skills-list">
                            {candidate.skills && candidate.skills.length > 0 ? (
                                candidate.skills.map((skill, index) => (
                                    <span key={index} className="skill-tag">{skill}</span>
                                ))
                            ) : (
                                <p className="text-muted">No skills listed.</p>
                            )}
                        </div>
                    </div>

                    {candidate.resumeFile && (
                        <div className="modal-section resume-section">
                            <h3>Resume</h3>
                            <div className="resume-preview-box">
                                <div className="resume-info">
                                    <span style={{ fontSize: '1.5rem', marginRight: '10px' }}>📄</span>
                                    <span>{candidate.resumeFileName}</span>
                                </div>
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={handleDownload}
                                    disabled={downloading}
                                >
                                    {downloading ? 'Downloading...' : 'Download PDF'}
                                </button>
                            </div>

                            {candidate.resume && (
                                <div className="resume-text-preview">
                                    <h4>Extracted Content Preview:</h4>
                                    <p className="resume-snippet">
                                        {candidate.resume.substring(0, 300)}...
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="btn btn-primary" onClick={handleContact}>Contact Candidate</button>
                    <button className="btn btn-outline" onClick={onClose}>Close</button>
                </div>
            </div>
        </div>
    );
};

export default CandidateModal;
