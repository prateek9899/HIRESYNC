import React, { useState } from 'react';

const InviteModal = ({ candidate, onClose, onInvite }) => {
    const [message, setMessage] = useState(`Hi ${candidate.name}, \n\nI was impressed by your profile and think you'd be a great fit for this role. I'd love to see you apply!\n\nBest,\n[Recruiter Name]`);
    const [sending, setSending] = useState(false);

    const handleSubmit = async () => {
        setSending(true);
        await onInvite(candidate._id, message);
        setSending(false);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '500px' }}>
                <div className="modal-header">
                    <h2>Invite {candidate.name}</h2>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>
                <div className="modal-body">
                    <p className="text-muted" style={{ marginBottom: '16px' }}>
                        Send a personalized message to encourage this candidate to apply.
                    </p>
                    <textarea
                        className="form-control"
                        rows="6"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Type your message here..."
                        style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }}
                    />
                </div>
                <div className="modal-footer" style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                    <button className="btn btn-outline" onClick={onClose} disabled={sending}>Cancel</button>
                    <button className="btn btn-primary" onClick={handleSubmit} disabled={sending}>
                        {sending ? 'Sending...' : 'Send Invitation 🚀'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default InviteModal;
