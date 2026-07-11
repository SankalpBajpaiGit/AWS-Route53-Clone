"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "../../utils/api";

interface HostedZone {
  id: string;
  name: string;
  type: string;
  comment: string;
  record_count: number;
  created_at: string;
}

export default function HostedZonesList() {
  const [zones, setZones] = useState<HostedZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  
  // Deletion Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchZones = async () => {
    setLoading(true);
    try {
      const data = await api.get(`/hosted-zones?search=${encodeURIComponent(search)}`);
      setZones(data);
      setSelectedZoneId(null);
    } catch (err) {
      console.error("Failed to fetch hosted zones", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchZones();
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search]);

  const handleDelete = async () => {
    if (!selectedZoneId) return;
    
    const selectedZone = zones.find(z => z.id === selectedZoneId);
    const expectedConfirm = selectedZone ? selectedZone.name.toLowerCase() : "delete";
    
    // AWS style confirmation requires typing the zone name or confirmation string
    if (confirmText.trim().toLowerCase() !== expectedConfirm && confirmText.trim().toLowerCase() !== "delete") {
      setDeleteError(`Please type 'delete' or the domain name '${expectedConfirm}' to confirm.`);
      return;
    }

    setDeleting(true);
    setDeleteError(null);
    try {
      await api.delete(`/hosted-zones/${selectedZoneId}`);
      setDeleteModalOpen(false);
      setConfirmText("");
      fetchZones();
    } catch (err: any) {
      setDeleteError(err.message || "Failed to delete hosted zone.");
    } finally {
      setDeleting(false);
    }
  };

  const getSelectedZone = () => {
    return zones.find(z => z.id === selectedZoneId);
  };

  return (
    <div className="zones-list-container">
      {/* Breadcrumbs */}
      <div className="aws-breadcrumbs">
        <Link href="/dashboard">Route 53</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <span>Hosted zones</span>
      </div>

      {/* Page Header */}
      <div className="aws-panel-header">
        <h1 className="zones-title">Hosted zones</h1>
        <div className="header-actions">
          <button 
            className="aws-button aws-button-secondary action-btn" 
            disabled={!selectedZoneId}
            onClick={() => {
              setDeleteError(null);
              setConfirmText("");
              setDeleteModalOpen(true);
            }}
          >
            Delete
          </button>
          <Link href="/hostedzones/create" className="aws-button aws-button-primary action-btn">
            Create hosted zone
          </Link>
        </div>
      </div>

      {/* Table Container */}
      <div className="aws-panel list-panel">
        {/* Search and count header */}
        <div className="table-controls">
          <div className="search-bar">
            <svg viewBox="0 0 24 24" width="16" height="16" className="search-icon" fill="currentColor">
              <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
            </svg>
            <input 
              type="text" 
              placeholder="Filter hosted zones by domain name or ID" 
              className="aws-input table-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <span className="zone-count">
            {loading ? "Loading..." : `${zones.length} hosted zone(s)`}
          </span>
        </div>

        {/* Table */}
        <div className="aws-table-container">
          <table className="aws-table">
            <thead>
              <tr>
                <th style={{ width: "40px" }}></th>
                <th>Domain name</th>
                <th>Hosted zone ID</th>
                <th>Type</th>
                <th>Comment</th>
                <th>Record count</th>
              </tr>
            </thead>
            <tbody>
              {loading && zones.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty-row">
                    <div className="table-spinner"></div>
                    Loading hosted zones...
                  </td>
                </tr>
              ) : zones.length === 0 ? (
                <tr>
                  <td colSpan={6} className="table-empty-row">
                    No hosted zones found. Create one to get started!
                  </td>
                </tr>
              ) : (
                zones.map((zone) => (
                  <tr 
                    key={zone.id} 
                    className={selectedZoneId === zone.id ? "selected" : ""}
                    onClick={() => setSelectedZoneId(zone.id === selectedZoneId ? null : zone.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input 
                        type="radio" 
                        name="selectedZone"
                        checked={selectedZoneId === zone.id}
                        onChange={() => setSelectedZoneId(zone.id === selectedZoneId ? null : zone.id)}
                      />
                    </td>
                    <td>
                      <Link 
                        href={`/hostedzones/${zone.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="zone-name-link"
                      >
                        {zone.name}
                      </Link>
                    </td>
                    <td className="mono-text">{zone.id}</td>
                    <td>
                      <span className={`aws-badge ${zone.type === "PUBLIC" ? "aws-badge-public" : "aws-badge-private"}`}>
                        {zone.type}
                      </span>
                    </td>
                    <td className="comment-cell" title={zone.comment}>
                      {zone.comment || "-"}
                    </td>
                    <td>{zone.record_count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteModalOpen && selectedZoneId && (
        <div className="aws-modal-overlay">
          <div className="aws-modal">
            <div className="aws-modal-header">
              <h2 className="aws-modal-title">Delete hosted zone</h2>
              <button className="aws-modal-close" onClick={() => setDeleteModalOpen(false)}>×</button>
            </div>
            <div className="aws-modal-body">
              {deleteError && (
                <div className="aws-alert aws-alert-error">
                  <div className="alert-content">
                    <strong>Error</strong>
                    <p>{deleteError}</p>
                  </div>
                </div>
              )}
              
              <p className="modal-warning">
                <strong>Warning:</strong> Deleting this hosted zone will delete all records within it. This action cannot be undone.
              </p>
              
              <div className="zone-details-box">
                <p><strong>Domain name:</strong> {getSelectedZone()?.name}</p>
                <p><strong>Hosted zone ID:</strong> {getSelectedZone()?.id}</p>
              </div>

              <div className="aws-form-group" style={{ marginTop: "20px" }}>
                <label className="aws-form-label">
                  To confirm deletion, type <code>delete</code> or the domain name <code>{getSelectedZone()?.name}</code>:
                </label>
                <input 
                  type="text" 
                  className="aws-input"
                  placeholder="Type to confirm"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                />
              </div>
            </div>
            <div className="aws-modal-footer">
              <button 
                className="aws-button aws-button-secondary" 
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button 
                className="aws-button aws-button-danger"
                onClick={handleDelete}
                disabled={deleting || !confirmText}
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .zones-list-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .zones-title {
          font-size: 24px;
          font-weight: 700;
        }

        .header-actions {
          display: flex;
          gap: 12px;
        }

        .list-panel {
          padding: 16px 20px;
        }

        .table-controls {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
          gap: 16px;
        }

        .search-bar {
          position: relative;
          flex: 1;
          max-width: 500px;
        }

        .search-icon {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary);
        }

        .table-search {
          padding-left: 36px;
          font-size: 13px;
        }

        .zone-count {
          font-size: 13px;
          color: var(--text-secondary);
          font-weight: 500;
        }

        .mono-text {
          font-family: monospace;
          font-size: 12px;
        }

        .zone-name-link {
          font-weight: 700;
        }

        .comment-cell {
          max-width: 250px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .table-empty-row {
          text-align: center;
          padding: 32px 0;
          color: var(--text-secondary);
          font-style: italic;
        }

        .table-spinner {
          width: 20px;
          height: 20px;
          border: 2px solid var(--border-color);
          border-top: 2px solid var(--btn-primary-bg);
          border-radius: 50%;
          animation: spin 1s linear infinite;
          display: inline-block;
          vertical-align: middle;
          margin-right: 8px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .modal-warning {
          color: var(--error-color);
          font-size: 13px;
          margin-bottom: 16px;
        }

        .zone-details-box {
          background-color: var(--bg-secondary);
          border: 1px solid var(--border-color);
          padding: 12px;
          font-size: 13px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .action-btn {
          border-radius: 20px;
        }
      `}</style>
    </div>
  );
}
