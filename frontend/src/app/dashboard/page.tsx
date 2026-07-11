"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../../utils/api";

export default function Dashboard() {
  const [hostedZoneCount, setHostedZoneCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCounts() {
      try {
        const zones = await api.get("/hosted-zones");
        setHostedZoneCount(zones.length);
      } catch (err) {
        console.error("Failed to load dashboard counts", err);
      } finally {
        setLoading(false);
      }
    }
    fetchCounts();
  }, []);

  return (
    <div className="dashboard-container">
      {/* Page Header */}
      <div className="aws-panel-header">
        <h1 className="dashboard-title">Route 53 Dashboard</h1>
        <div className="header-actions">
          <Link href="/hostedzones/create" className="aws-button aws-button-primary">
            Create hosted zone
          </Link>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Left Column: Resource summary */}
        <div className="dashboard-main-column">
          <div className="aws-panel">
            <h2 className="panel-title-large">DNS management</h2>
            <p className="panel-subtitle">Manage public or private DNS domains and records.</p>
            
            <div className="resource-cards-grid">
              <div className="resource-card">
                <span className="card-label">Hosted zones</span>
                <span className="card-value">
                  {loading ? (
                    <span className="value-spinner"></span>
                  ) : (
                    hostedZoneCount ?? 0
                  )}
                </span>
                <Link href="/hostedzones" className="card-link">
                  View hosted zones
                </Link>
              </div>

              <div className="resource-card mock-card">
                <span className="card-label">Health checks</span>
                <span className="card-value">0</span>
                <Link href="/healthchecks" className="card-link">
                  Manage health checks
                </Link>
              </div>

              <div className="resource-card mock-card">
                <span className="card-label">Traffic policies</span>
                <span className="card-value">0</span>
                <Link href="/trafficpolicies" className="card-link">
                  Manage traffic policies
                </Link>
              </div>
            </div>
          </div>

          <div className="aws-panel">
            <h2 className="panel-title-large">How Route 53 works</h2>
            <div className="workflow-steps">
              <div className="workflow-step">
                <div className="step-num">1</div>
                <strong>Register or import domain</strong>
                <p>Register a new domain, or import your existing domain name into Hosted Zones.</p>
              </div>
              <div className="workflow-step">
                <div className="step-num">2</div>
                <strong>Create DNS records</strong>
                <p>Define record sets (A, CNAME, etc.) to tell Route 53 how to route Internet traffic for your domain.</p>
              </div>
              <div className="workflow-step">
                <div className="step-num">3</div>
                <strong>Route users</strong>
                <p>Route traffic to AWS resources (S3, EC2) or external web servers globally.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sidebar info & Quick Links */}
        <div className="dashboard-side-column">
          <div className="aws-panel quick-links-panel">
            <h3 className="panel-title-small">Quick links</h3>
            <ul className="quick-links-list">
              <li>
                <Link href="/hostedzones/create">Create hosted zone</Link>
              </li>
              <li>
                <Link href="/hostedzones">View records table</Link>
              </li>
              <li>
                <Link href="/healthchecks">Configure routing health checks</Link>
              </li>
              <li>
                <a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html" target="_blank" rel="noreferrer">
                  Route 53 Developer Guide ↗
                </a>
              </li>
            </ul>
          </div>

          <div className="aws-panel info-panel">
            <h3 className="panel-title-small">Domain Registration</h3>
            <p className="info-text">
              Route 53 supports registration for hundreds of top-level domains (TLDs). Check back later for fully integrated AWS Billing and domain purchasing.
            </p>
            <div className="info-badge">Features Coming Soon</div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .dashboard-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .dashboard-title {
          font-size: 24px;
          font-weight: 700;
          color: var(--text-primary);
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: 2fr 1fr;
          gap: 24px;
        }

        @media (max-width: 992px) {
          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }

        .panel-title-large {
          font-size: 18px;
          font-weight: 700;
          margin-bottom: 4px;
          color: var(--text-primary);
        }

        .panel-subtitle {
          font-size: 13px;
          color: var(--text-secondary);
          margin-bottom: 24px;
        }

        .resource-cards-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
        }

        .resource-card {
          border: 1px solid var(--border-color);
          background-color: var(--bg-secondary);
          padding: 20px;
          display: flex;
          flex-direction: column;
          border-radius: 4px;
        }

        .mock-card {
          opacity: 0.85;
        }

        .card-label {
          font-size: 12px;
          font-weight: 700;
          color: var(--text-secondary);
          text-transform: uppercase;
        }

        .card-value {
          font-size: 32px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 12px 0;
          display: flex;
          align-items: center;
        }

        .value-spinner {
          width: 24px;
          height: 24px;
          border: 3px solid var(--border-color);
          border-top: 3px solid var(--btn-primary-bg);
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .card-link {
          font-size: 13px;
          font-weight: 700;
        }

        .workflow-steps {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 24px;
        }

        .workflow-step {
          position: relative;
          padding-left: 48px;
        }

        .step-num {
          position: absolute;
          left: 0;
          top: 0;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background-color: var(--bg-tertiary);
          border: 2px solid var(--border-color-dark);
          color: var(--text-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 14px;
        }

        .workflow-step strong {
          display: block;
          font-size: 14px;
          margin-bottom: 4px;
          color: var(--text-primary);
        }

        .workflow-step p {
          font-size: 13px;
          color: var(--text-secondary);
        }

        .panel-title-small {
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 16px;
          color: var(--text-primary);
          text-transform: uppercase;
        }

        .quick-links-list {
          list-style: none;
        }

        .quick-links-list li {
          margin-bottom: 10px;
        }

        .quick-links-list li a {
          font-size: 13px;
        }

        .info-text {
          font-size: 13px;
          color: var(--text-secondary);
          margin-bottom: 16px;
          line-height: 1.6;
        }

        .info-badge {
          display: inline-block;
          font-size: 11px;
          font-weight: 700;
          background-color: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          padding: 4px 10px;
          border-radius: 4px;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
