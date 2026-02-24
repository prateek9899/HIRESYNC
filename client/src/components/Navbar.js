import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <div className="nav-container">
                <Link to="/" className="nav-logo">
                    <span className="logo-icon">⚡</span>
                    <span className="logo-text">HireSync</span>
                </Link>
                <div className="nav-links">
                    <Link to="/jobs" className="nav-link">Jobs</Link>
                    {user ? (
                        <>
                            <Link to="/dashboard" className="nav-link">Dashboard</Link>
                            {user.role === 'recruiter' && (
                                <Link to="/post-job" className="nav-link">Post Job</Link>
                            )}
                            {user.role === 'candidate' && (
                                <Link to="/my-applications" className="nav-link">Applications</Link>
                            )}
                            <Link to="/profile" className="nav-link">Profile</Link>
                            <button onClick={handleLogout} className="btn btn-outline btn-sm">Logout</button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="nav-link">Login</Link>
                            <Link to="/register" className="btn btn-primary btn-sm">Sign Up</Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
