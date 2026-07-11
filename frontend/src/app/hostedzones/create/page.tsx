"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "../../../utils/api";

export default function CreateHostedZone() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState("PUBLIC");
  const [comment, setComment] = useState("");
  
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!name.trim()) {
      setError("Domain name is required.");
      return;
    }

    setSubmitting(true);
    try {
      await api.post("/hosted-zones", {
        name: name.trim(),
        type,
        comment: comment.trim() || null
      });
      router.push("/hostedzones");
    } catch (err: any) {
      setError(err.message || "Failed to create hosted zone.");
      setSubmitting(false);
    }
  };

  return (
    <div className="create-zone-container">
      {/* Breadcrumbs */}
      <div className="aws-breadcrumbs">
        <Link href="/dashboard">Route 53</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <Link href="/hostedzones">Hosted zones</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <span>Create hosted zone</span>
      </div>

      {/* Title */}
      <div className="aws-panel-header">
        <h1 className="create-title">Create hosted zone</h1>
      </div>

      {/* Main Form Panel */}
      <form onSubmit={handleSubmit} className="create-zone-form">
        {error && (
          <div className="aws-alert aws-alert-error">
            <div className="alert-content">
              <strong>Error creating hosted zone</strong>
              <p>{error}</p>
            </div>
          </div>
        )}

        <div className="aws-panel form-panel">
          <h2 className="form-panel-title">Hosted zone configuration</h2>
          
          {/* Domain Name */}
          <div className="aws-form-group">
            <label className="aws-form-label" htmlFor="zone-name">Domain name</label>
            <span className="aws-form-description">
              Enter the domain name that you want to route traffic for. Example: <code>example.com</code>
            </span>
            <input 
              type="text" 
              id="zone-name"
              className="aws-input" 
              placeholder="example.com"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={submitting}
              maxLength={255}
            />
          </div>

          {/* Comment */}
          <div className="aws-form-group">
            <label className="aws-form-label" htmlFor="zone-comment">Comment - <i>optional</i></label>
            <span className="aws-form-description">
              Enter an optional description for this hosted zone.
            </span>
            <textarea 
              id="zone-comment"
              className="aws-textarea" 
              rows={3}
              placeholder="My production domain hosted zone"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              disabled={submitting}
              maxLength={255}
            />
          </div>

          {/* Type */}
          <div className="aws-form-group">
            <label className="aws-form-label">Type</label>
            <span className="aws-form-description">
              Choose whether you want Route 53 to route traffic on the public internet, or within an Amazon VPC.
            </span>
            <div className="aws-radio-group">
              <label className="aws-radio-option">
                <input 
                  type="radio" 
                  name="zoneType" 
                  value="PUBLIC" 
                  checked={type === "PUBLIC"}
                  onChange={() => setType("PUBLIC")}
                  disabled={submitting}
                />
                <div className="aws-radio-option-content">
                  <span className="aws-radio-option-title">Public hosted zone</span>
                  <span className="aws-radio-option-desc">
                    Routes traffic on the internet. Anyone can view records in a public hosted zone.
                  </span>
                </div>
              </label>

              <label className="aws-radio-option">
                <input 
                  type="radio" 
                  name="zoneType" 
                  value="PRIVATE" 
                  checked={type === "PRIVATE"}
                  onChange={() => setType("PRIVATE")}
                  disabled={submitting}
                />
                <div className="aws-radio-option-content">
                  <span className="aws-radio-option-title">Private hosted zone</span>
                  <span className="aws-radio-option-desc">
                    Routes traffic within one or more Amazon VPCs that you associate with the hosted zone.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="form-actions">
          <Link href="/hostedzones" className="aws-button aws-button-secondary">
            Cancel
          </Link>
          <button 
            type="submit" 
            className="aws-button aws-button-primary"
            disabled={submitting}
          >
            {submitting ? "Creating..." : "Create hosted zone"}
          </button>
        </div>
      </form>

      <style jsx>{`
        .create-zone-container {
          max-width: 800px;
          margin: 0 auto;
        }

        .create-title {
          font-size: 24px;
          font-weight: 700;
        }

        .form-panel-title {
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 20px;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
        }

        .form-panel {
          padding: 24px;
        }

        .form-actions {
          display: flex;
          justify-content: flex-end;
          gap: 16px;
          margin-top: 24px;
        }

        .alert-content {
          font-size: 13px;
        }
      `}</style>
    </div>
  );
}
