"use client";

import Link from "next/link";

interface MockedPageProps {
  title: string;
  description: string;
  comingSoonFeatures: string[];
}

export default function MockedPage({ title, description, comingSoonFeatures }: MockedPageProps) {
  return (
    <div className="mocked-page-container">
      {/* Breadcrumbs */}
      <div className="aws-breadcrumbs">
        <Link href="/dashboard">Route 53</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <span>{title}</span>
      </div>

      {/* Main Panel */}
      <div className="aws-panel mock-panel">
        <div className="mock-panel-header">
          <div className="mock-icon-box">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="#ec7211">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 17h-2v-2h2v2zm2.07-7.75l-.9.92C13.45 12.9 13 13.5 13 15h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26c.37-.36.59-.86.59-1.41 0-1.1-.9-2-2-2s-2 .9-2 2H7c0-2.76 2.24-5 5-5s5 2.24 5 5c0 1.04-.42 1.99-1.07 2.75z"/>
            </svg>
          </div>
          <div className="mock-text-box">
            <h1 className="mock-title">{title}</h1>
            <p className="mock-desc">{description}</p>
          </div>
        </div>

        <div className="coming-soon-details">
          <h2 className="coming-soon-title">Planned Integration Features</h2>
          <ul className="features-list">
            {comingSoonFeatures.map((feature, idx) => (
              <li key={idx} className="feature-item">
                <span className="bullet-icon">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                    <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/>
                  </svg>
                </span>
                <span className="feature-text">{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel-actions">
          <Link href="/dashboard" className="aws-button aws-button-primary">
            Return to Dashboard
          </Link>
        </div>
      </div>

      <style jsx>{`
        .mocked-page-container {
          max-width: 900px;
          margin: 0 auto;
        }

        .mock-panel {
          padding: 40px;
          text-align: left;
        }

        .mock-panel-header {
          display: flex;
          gap: 24px;
          align-items: flex-start;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 24px;
          margin-bottom: 32px;
        }

        .mock-icon-box {
          background-color: var(--bg-secondary);
          border: 1px solid var(--border-color);
          padding: 12px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .mock-title {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-primary);
        }

        .mock-desc {
          font-size: 14px;
          color: var(--text-secondary);
          margin-top: 6px;
          line-height: 1.6;
        }

        .coming-soon-details {
          margin-bottom: 32px;
        }

        .coming-soon-title {
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 16px;
          color: var(--text-primary);
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .features-list {
          list-style: none;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }

        @media (max-width: 600px) {
          .features-list {
            grid-template-columns: 1fr;
          }
        }

        .feature-item {
          display: flex;
          align-items: center;
          gap: 10px;
          color: var(--text-secondary);
        }

        .bullet-icon {
          color: var(--success-color);
          display: flex;
          align-items: center;
        }

        .feature-text {
          font-size: 13.5px;
        }

        .panel-actions {
          display: flex;
          justify-content: flex-start;
        }
      `}</style>
    </div>
  );
}
