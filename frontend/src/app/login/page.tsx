"use client";

import { useState } from "react";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username || !password) {
      setError("Username and password are required.");
      return;
    }
    
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(username, password);
      } else {
        await login(username, password);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during authentication.");
      setSubmitting(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="aws-logo-header">
          <svg viewBox="0 0 24 24" width="40" height="40" fill="#ec7211">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
          </svg>
          <h2>AWS Route 53 Console</h2>
        </div>
        
        <div className="login-tabs">
          <button 
            type="button" 
            className={`login-tab-btn ${!isRegister ? "active" : ""}`}
            onClick={() => { setIsRegister(false); setError(null); }}
          >
            Sign In
          </button>
          <button 
            type="button" 
            className={`login-tab-btn ${isRegister ? "active" : ""}`}
            onClick={() => { setIsRegister(true); setError(null); }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="aws-alert aws-alert-error">
              <div className="alert-content">
                <strong>Authentication Alert</strong>
                <p>{error}</p>
              </div>
            </div>
          )}

          <div className="aws-form-group">
            <label className="aws-form-label" htmlFor="username">Username</label>
            <input 
              type="text" 
              id="username"
              className="aws-input" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter your username"
              required
            />
          </div>

          <div className="aws-form-group">
            <label className="aws-form-label" htmlFor="password">Password</label>
            <input 
              type="password" 
              id="password"
              className="aws-input" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
            />
          </div>

          <button 
            type="submit" 
            className="aws-button aws-button-primary submit-btn"
            disabled={submitting}
          >
            {submitting ? "Signing in..." : isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        <div className="mock-credentials-hint">
          <p><strong>Note:</strong> Enter any credentials to create/access your private workspace sandbox. Data persists in your SQLite database instance.</p>
        </div>
      </div>

      <style jsx>{`
        .login-container {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background-color: var(--bg-secondary);
          padding: 20px;
        }

        .login-card {
          background-color: var(--bg-primary);
          border: 1px solid var(--border-color);
          width: 100%;
          max-width: 420px;
          padding: 32px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
          border-radius: 4px;
        }

        .aws-logo-header {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          margin-bottom: 24px;
          text-align: center;
        }

        .aws-logo-header h2 {
          font-size: 20px;
          font-weight: 700;
          color: var(--text-primary);
        }

        .login-tabs {
          display: flex;
          border-bottom: 1px solid var(--border-color);
          margin-bottom: 24px;
        }

        .login-tab-btn {
          flex: 1;
          background: none;
          border: none;
          padding: 10px;
          font-weight: 700;
          color: var(--text-secondary);
          cursor: pointer;
          border-bottom: 3px solid transparent;
          transition: all 0.15s ease;
        }

        .login-tab-btn:hover {
          color: var(--text-primary);
        }

        .login-tab-btn.active {
          color: var(--text-primary);
          border-bottom-color: var(--btn-primary-bg);
        }

        .login-form {
          display: flex;
          flex-direction: column;
        }

        .submit-btn {
          margin-top: 8px;
          width: 100%;
          border-radius: 4px;
          height: 38px;
        }

        .alert-content {
          font-size: 13px;
        }

        .mock-credentials-hint {
          margin-top: 24px;
          font-size: 11px;
          color: var(--text-secondary);
          border-top: 1px dashed var(--border-color);
          padding-top: 16px;
          text-align: center;
        }
      `}</style>
    </div>
  );
}
