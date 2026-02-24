import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register as registerAPI } from '../api/api';
import { useAuth } from '../context/AuthContext';

const Register = () => {
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', role: 'candidate', skills: '', company: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { loginUser } = useAuth();
    const navigate = useNavigate();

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
                skills: formData.role === 'candidate' && formData.skills
                    ? formData.skills.split(',').map(s => s.trim()).filter(Boolean)
                    : []
            };
            const res = await registerAPI(payload);
            loginUser(res.data.token, res.data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed');
        }
        setLoading(false);
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-header">
                    <h1>Create Account</h1>
                    <p>Join HireSync and unlock opportunities</p>
                </div>
                {error && <div className="alert alert-error">{error}</div>}
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Full Name</label>
                        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" required />
                    </div>
                    <div className="form-group">
                        <label>Email</label>
                        <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Min 6 characters" required minLength="6" />
                    </div>
                    <div className="form-group">
                        <label>I am a...</label>
                        <select name="role" value={formData.role} onChange={handleChange}>
                            <option value="candidate">Job Candidate</option>
                            <option value="recruiter">Recruiter</option>
                        </select>
                    </div>
                    {formData.role === 'candidate' && (
                        <div className="form-group">
                            <label>Skills (comma separated)</label>
                            <input type="text" name="skills" value={formData.skills} onChange={handleChange} placeholder="React, Node.js, Python" />
                        </div>
                    )}
                    {formData.role === 'recruiter' && (
                        <div className="form-group">
                            <label>Company</label>
                            <input type="text" name="company" value={formData.company} onChange={handleChange} placeholder="Your company name" />
                        </div>
                    )}
                    <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
                        {loading ? 'Creating...' : 'Create Account'}
                    </button>
                </form>
                <div className="auth-footer">
                    Already have an account? <Link to="/login">Sign in</Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
