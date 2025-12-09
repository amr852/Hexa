import React, { useState } from 'react';
import axios from 'axios';
import './HukshaWidget.css';

const HukshaWidget = ({ onInsert }) => {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('token');

  const askHuksha = async () => {
    if (!question.trim()) return;
    setLoading(true);
    try {
      const { data } = await axios.post(
        '/api/chat/huksha',
        { question },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAnswer(data.answer);
    } catch (err) {
      setAnswer('Sorry, I could not process your question right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="huksha-wrapper">
      {open && (
        <div className="huksha-modal" onClick={() => setOpen(false)}>
          <div className="huksha-panel" onClick={(e) => e.stopPropagation()}>
            <h4>Huksha — Assistant</h4>
            <textarea
              placeholder="Ask Huksha anything about the system..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            />
            <div className="huksha-actions">
              <button onClick={() => { setQuestion(''); setAnswer(null); }}>Clear</button>
              <button onClick={askHuksha} disabled={loading}>{loading ? 'Asking…' : 'Ask'}</button>
            </div>
            {answer && (
              <div className="huksha-answer">
                <pre>{answer}</pre>
                <div className="huksha-answer-actions">
                  <button onClick={() => { onInsert && onInsert(answer); setOpen(false); }}>Insert into chat</button>
                  <button onClick={() => { setAnswer(null); }}>Close</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <button className="huksha-button" onClick={() => setOpen((s) => !s)}>
        Huksha
      </button>
    </div>
  );
};

export default HukshaWidget;
