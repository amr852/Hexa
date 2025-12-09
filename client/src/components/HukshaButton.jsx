import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Robot } from 'phosphor-react';
import './HukshaButton.css';

const HukshaButton = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const user = localStorage.getItem("user");

    // Paths where the button should be hidden
    const hiddenPaths = [
        '/login',
        '/signup',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/chat/huksha-bot' // Don't show when already chatting with Huksha
    ];

    // Hide if user is not logged in or if the path is in the hidden list
    if (!user || hiddenPaths.some(path => location.pathname.startsWith(path))) {
        return null;
    }

    const handleClick = () => {
        navigate('/chat/huksha-bot');
    };

    return (
        <div className="huksha-fab-container">
            <button className="huksha-fab" onClick={handleClick} aria-label="Chat with Huksha Bot">
                <Robot size={32} weight="fill" />
            </button>
            <div className="huksha-tooltip">Hi, I am Huksha Bot, let me help you</div>
        </div>
    );
};

export default HukshaButton;