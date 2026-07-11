"use client";

import { useAuth } from "../../context/AuthContext";
import { useEffect, useState } from "react";

export default function TopNav() {
  const { user, logout } = useAuth();
  const [theme, setTheme] = useState("light");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("route53_theme") || "light";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("route53_theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  if (!user) return null;

  return (
    <header className="aws-topnav">
      <div className="topnav-left">
        <div className="aws-logo-icon">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
          </svg>
        </div>
        <span className="topnav-title">AWS Route 53</span>
        <span className="topnav-console-badge">Console</span>
      </div>

      <div className="topnav-search-container">
        <input 
          type="text" 
          placeholder="Search for services, features, marketplace products, and docs" 
          className="topnav-search-input"
          disabled
        />
        <span className="search-shortcut">/</span>
      </div>

      <div className="topnav-right">
        {/* Dark Mode Switcher */}
        <button className="theme-toggle-btn" onClick={toggleTheme} title="Toggle Dark/Light Mode">
          {theme === "light" ? (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          )}
        </button>

        {/* User Account Dropdown */}
        <div className="account-dropdown-container">
          <button className="account-btn" onClick={() => setDropdownOpen(!dropdownOpen)}>
            <span className="user-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </span>
            <span className="username-text">{user.username} @ AWS</span>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="account-dropdown-menu">
              <div className="dropdown-header">
                <strong>My Account</strong>
                <span className="account-id">Account ID: 1234-5678-9012</span>
              </div>
              <hr />
              <button className="dropdown-item" onClick={logout}>
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .aws-topnav {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background-color: var(--aws-nav-bg);
          color: var(--aws-nav-text);
          height: var(--nav-height);
          padding: 0 16px;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          z-index: 100;
          border-bottom: 1px solid var(--border-color);
        }

        .topnav-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .aws-logo-icon {
          color: #ec7211;
          display: flex;
          align-items: center;
        }

        .topnav-title {
          font-weight: 700;
          font-size: 15px;
          letter-spacing: 0.5px;
        }

        .topnav-console-badge {
          background-color: var(--bg-tertiary);
          color: var(--text-primary);
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 4px;
          text-transform: uppercase;
        }

        .topnav-search-container {
          display: flex;
          align-items: center;
          width: 400px;
          max-width: 40vw;
          position: relative;
        }

        .topnav-search-input {
          width: 100%;
          background-color: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #ffffff;
          padding: 5px 32px 5px 12px;
          font-size: 12px;
          border-radius: 4px;
          outline: none;
        }

        .search-shortcut {
          position: absolute;
          right: 12px;
          color: rgba(255, 255, 255, 0.4);
          font-size: 11px;
          border: 1px solid rgba(255, 255, 255, 0.2);
          padding: 0 4px;
          border-radius: 3px;
        }

        .topnav-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .theme-toggle-btn {
          background: none;
          border: none;
          color: var(--aws-nav-text);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.1s;
        }

        .theme-toggle-btn:hover {
          background-color: rgba(255, 255, 255, 0.1);
        }

        .account-dropdown-container {
          position: relative;
        }

        .account-btn {
          background: none;
          border: none;
          color: var(--aws-nav-text);
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          padding: 6px 10px;
          border-radius: 4px;
        }

        .account-btn:hover {
          background-color: rgba(255, 255, 255, 0.1);
        }

        .user-icon {
          display: flex;
          align-items: center;
        }

        .username-text {
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .account-dropdown-menu {
          position: absolute;
          right: 0;
          top: 36px;
          background-color: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 4px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
          width: 220px;
          z-index: 200;
          color: var(--text-primary);
          padding: 8px 0;
        }

        .dropdown-header {
          padding: 8px 16px;
          display: flex;
          flex-direction: column;
          font-size: 13px;
        }

        .account-id {
          font-size: 11px;
          color: var(--text-secondary);
          margin-top: 2px;
        }

        hr {
          border: 0;
          border-top: 1px solid var(--border-color);
          margin: 6px 0;
        }

        .dropdown-item {
          width: 100%;
          text-align: left;
          background: none;
          border: none;
          color: var(--text-primary);
          padding: 8px 16px;
          font-size: 13px;
          cursor: pointer;
          transition: background-color 0.1s;
        }

        .dropdown-item:hover {
          background-color: var(--bg-tertiary);
          color: var(--link-color);
        }
      `}</style>
    </header>
  );
}
