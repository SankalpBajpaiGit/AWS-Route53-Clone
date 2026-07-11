"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { api } from "../../../utils/api";

interface HostedZone {
  id: string;
  name: string;
  type: string;
  comment: string;
  record_count: number;
}

interface DNSRecord {
  id: string;
  hosted_zone_id: string;
  name: string;
  type: string;
  ttl: number;
  values: string[];
  routing_policy: string;
  set_identifier?: string;
  weight?: number;
  failover_type?: string;
  geolocation_country?: string;
  is_alias: boolean;
  alias_target?: string;
}

export default function HostedZoneDetails() {
  const { zoneId } = useParams();
  const router = useRouter();

  const [zone, setZone] = useState<HostedZone | null>(null);
  const [records, setRecords] = useState<DNSRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  // Record selection
  const [selectedRecordIds, setSelectedRecordIds] = useState<string[]>([]);

  // Modals
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState("bind"); // bind or json
  const [exportContent, setExportContent] = useState("");
  const [exportLoading, setExportLoading] = useState(false);
  
  // File Import State
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load zone & records
  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const zoneData = await api.get(`/hosted-zones/${zoneId}`);
      setZone(zoneData);
      
      const recordsData = await api.get(
        `/hosted-zones/${zoneId}/records?search=${encodeURIComponent(search)}&type_filter=${typeFilter}`
      );
      setRecords(recordsData);
      setSelectedRecordIds([]);
    } catch (err: any) {
      setError(err.message || "Failed to load hosted zone records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [zoneId]);

  // Debounce search and type changes
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      // Don't run on initial load
      if (zone) {
        api.get(
          `/hosted-zones/${zoneId}/records?search=${encodeURIComponent(search)}&type_filter=${typeFilter}`
        ).then(setRecords).catch(console.error);
        setSelectedRecordIds([]);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [search, typeFilter]);

  // Record deletion
  const handleDeleteRecords = async () => {
    if (selectedRecordIds.length === 0) return;
    
    // Validate we are not deleting default SOA/NS records
    const recordsToDelete = records.filter(r => selectedRecordIds.includes(r.id));
    const hasDefaultRecords = recordsToDelete.some(
      r => r.name === zone?.name && (r.type === "SOA" || r.type === "NS")
    );

    if (hasDefaultRecords) {
      alert("You cannot delete the zone apex SOA and NS records. Deselect them and try again.");
      return;
    }

    if (!confirm(`Are you sure you want to delete the ${selectedRecordIds.length} selected record(s)?`)) {
      return;
    }

    try {
      await api.post(`/hosted-zones/${zoneId}/records/bulk-delete`, {
        record_ids: selectedRecordIds
      });
      loadData();
    } catch (err: any) {
      alert(err.message || "Failed to delete records.");
    }
  };

  // Export Zone Handler
  const handleExportZone = async () => {
    setExportLoading(true);
    try {
      const res = await api.get(`/hosted-zones/${zoneId}/export?format=${exportFormat}`);
      if (exportFormat === "bind") {
        setExportContent(res.bind_file);
      } else {
        setExportContent(JSON.stringify(res, null, 2));
      }
    } catch (err: any) {
      setExportContent("Error generating export file: " + err.message);
    } finally {
      setExportLoading(false);
    }
  };

  useEffect(() => {
    if (exportModalOpen) {
      handleExportZone();
    }
  }, [exportModalOpen, exportFormat]);

  // Import BIND file Handler
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;

    setImporting(true);
    setImportError(null);
    setImportResult(null);

    const formData = new FormData();
    formData.append("file", importFile);

    try {
      const res = await api.postMultipart(`/hosted-zones/${zoneId}/import-bind`, formData);
      setImportResult(res);
      loadData();
    } catch (err: any) {
      setImportError(err.message || "Failed to import BIND file.");
    } finally {
      setImporting(false);
    }
  };

  // Toggle selection
  const handleSelectRecord = (id: string, isDefault: boolean) => {
    if (isDefault) return; // Prevent selection of default records
    setSelectedRecordIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      // Select all records EXCEPT default zone apex SOA/NS records
      const selectableIds = records
        .filter(r => !(r.name === zone?.name && (r.type === "SOA" || r.type === "NS")))
        .map(r => r.id);
      setSelectedRecordIds(selectableIds);
    } else {
      setSelectedRecordIds([]);
    }
  };

  const getRecordPolicyBadge = (r: DNSRecord) => {
    if (r.routing_policy === "SIMPLE") return "Simple";
    if (r.routing_policy === "WEIGHTED") return `Weighted (${r.weight})`;
    if (r.routing_policy === "FAILOVER") return `Failover (${r.failover_type})`;
    if (r.routing_policy === "GEOLOCATION") return `Geolocation (${r.geolocation_country})`;
    return r.routing_policy;
  };

  return (
    <div className="zone-details-container">
      {/* Breadcrumbs */}
      <div className="aws-breadcrumbs">
        <Link href="/dashboard">Route 53</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <Link href="/hostedzones">Hosted zones</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <span className="mono-text">{zoneId}</span>
      </div>

      {error && (
        <div className="aws-alert aws-alert-error">
          <div className="alert-content">
            <strong>Error</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {zone && (
        <>
          {/* Page Title & Actions */}
          <div className="aws-panel-header">
            <div>
              <h1 className="zone-title">{zone.name}</h1>
              <span className="zone-id-subtitle">Hosted zone ID: <code className="mono-text">{zone.id}</code></span>
            </div>
            <div className="header-actions">
              <button 
                className="aws-button aws-button-secondary action-btn"
                onClick={() => setExportModalOpen(true)}
              >
                Export zone
              </button>
              <button 
                className="aws-button aws-button-secondary action-btn"
                onClick={() => setImportModalOpen(true)}
              >
                Import BIND file
              </button>
              <Link 
                href={`/hostedzones/${zoneId}/create-record`} 
                className="aws-button aws-button-primary action-btn"
              >
                Create record
              </Link>
            </div>
          </div>

          {/* Zone Details Cards */}
          <div className="zone-summary-cards">
            <div className="summary-card">
              <span className="card-label">Type</span>
              <span className={`aws-badge summary-badge ${zone.type === "PUBLIC" ? "aws-badge-public" : "aws-badge-private"}`}>
                {zone.type}
              </span>
            </div>
            <div className="summary-card">
              <span className="card-label">Record Count</span>
              <span className="summary-val">{zone.record_count}</span>
            </div>
            <div className="summary-card comment-card">
              <span className="card-label">Description / Comment</span>
              <span className="summary-val comment-val">{zone.comment || "-"}</span>
            </div>
          </div>

          {/* Records Management Section */}
          <div className="aws-panel records-panel">
            <div className="records-panel-header">
              <h2 className="records-section-title">Records ({records.length})</h2>
              
              <div className="bulk-record-actions">
                <button 
                  className="aws-button aws-button-secondary action-btn delete-btn"
                  disabled={selectedRecordIds.length === 0}
                  onClick={handleDeleteRecords}
                >
                  Delete records
                </button>
              </div>
            </div>

            {/* Table Controls (Search + Filters) */}
            <div className="table-controls">
              <div className="search-bar">
                <svg viewBox="0 0 24 24" width="16" height="16" className="search-icon" fill="currentColor">
                  <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
                </svg>
                <input 
                  type="text" 
                  placeholder="Search records by name or route value" 
                  className="aws-input table-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="filter-dropdown">
                <select 
                  className="aws-select type-select"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                >
                  <option value="">All record types</option>
                  <option value="A">A (IPv4 Address)</option>
                  <option value="AAAA">AAAA (IPv6 Address)</option>
                  <option value="CNAME">CNAME (Canonical Name)</option>
                  <option value="TXT">TXT (Text)</option>
                  <option value="MX">MX (Mail Exchange)</option>
                  <option value="NS">NS (Name Server)</option>
                  <option value="SOA">SOA (Start of Authority)</option>
                  <option value="SRV">SRV (Service locator)</option>
                  <option value="CAA">CAA (Certification Authority Authorization)</option>
                </select>
              </div>
            </div>

            {/* Records Table */}
            <div className="aws-table-container">
              <table className="aws-table">
                <thead>
                  <tr>
                    <th style={{ width: "40px" }}>
                      <input 
                        type="checkbox" 
                        onChange={handleSelectAll}
                        checked={
                          selectedRecordIds.length > 0 &&
                          selectedRecordIds.length === records.filter(
                            r => !(r.name === zone?.name && (r.type === "SOA" || r.type === "NS"))
                          ).length
                        }
                      />
                    </th>
                    <th>Record name</th>
                    <th style={{ width: "80px" }}>Type</th>
                    <th>Routing policy</th>
                    <th style={{ width: "80px" }}>TTL (s)</th>
                    <th>Value / Route traffic to</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="table-empty-row">
                        <div className="table-spinner"></div>
                        Loading records...
                      </td>
                    </tr>
                  ) : records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="table-empty-row">
                        No records match the current filter.
                      </td>
                    </tr>
                  ) : (
                    records.map((rec) => {
                      const isDefaultRecord = rec.name === zone.name && (rec.type === "SOA" || rec.type === "NS");
                      const isChecked = selectedRecordIds.includes(rec.id);
                      return (
                        <tr 
                          key={rec.id}
                          className={isChecked ? "selected" : ""}
                          onClick={() => handleSelectRecord(rec.id, isDefaultRecord)}
                          style={isDefaultRecord ? { opacity: 0.85 } : { cursor: "pointer" }}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input 
                              type="checkbox" 
                              checked={isChecked}
                              disabled={isDefaultRecord}
                              onChange={() => handleSelectRecord(rec.id, isDefaultRecord)}
                              title={isDefaultRecord ? "Apex SOA/NS records cannot be selected or deleted." : undefined}
                            />
                          </td>
                          <td className="bold-cell mono-text">{rec.name}</td>
                          <td>
                            <span className="record-type-tag">{rec.type}</span>
                          </td>
                          <td>
                            <span className="routing-policy-text">{getRecordPolicyBadge(rec)}</span>
                            {rec.set_identifier && (
                              <span className="set-id-label" title="Set Identifier"> [{rec.set_identifier}]</span>
                            )}
                          </td>
                          <td className="mono-text">{rec.ttl}</td>
                          <td className="value-cell">
                            {rec.is_alias ? (
                              <div className="alias-value-box">
                                <span className="alias-tag">Alias</span>
                                <span className="mono-text">{rec.alias_target}</span>
                              </div>
                            ) : (
                              <div className="raw-values">
                                {rec.values.map((val, idx) => (
                                  <div key={idx} className="mono-text">{val}</div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Export Modal */}
      {exportModalOpen && zone && (
        <div className="aws-modal-overlay">
          <div className="aws-modal export-modal">
            <div className="aws-modal-header">
              <h2 className="aws-modal-title">Export DNS records</h2>
              <button className="aws-modal-close" onClick={() => setExportModalOpen(false)}>×</button>
            </div>
            <div className="aws-modal-body">
              <div className="aws-form-group">
                <label className="aws-form-label">Export Format</label>
                <div className="export-format-toggles">
                  <button 
                    className={`format-toggle-btn ${exportFormat === "bind" ? "active" : ""}`}
                    onClick={() => setExportFormat("bind")}
                  >
                    BIND Zone File Format
                  </button>
                  <button 
                    className={`format-toggle-btn ${exportFormat === "json" ? "active" : ""}`}
                    onClick={() => setExportFormat("json")}
                  >
                    JSON Format
                  </button>
                </div>
              </div>

              <div className="aws-form-group">
                <label className="aws-form-label">Zone File Output</label>
                {exportLoading ? (
                  <div className="export-spinner-box">
                    <div className="table-spinner"></div> Generating file...
                  </div>
                ) : (
                  <textarea 
                    className="aws-textarea export-textarea mono-text" 
                    readOnly
                    rows={12}
                    value={exportContent}
                    onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                  />
                )}
              </div>
              <p className="export-hint">Click inside the text area to select all, then copy the contents.</p>
            </div>
            <div className="aws-modal-footer">
              <button className="aws-button aws-button-secondary" onClick={() => setExportModalOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {importModalOpen && zone && (
        <div className="aws-modal-overlay">
          <div className="aws-modal">
            <form onSubmit={handleImportSubmit}>
              <div className="aws-modal-header">
                <h2 className="aws-modal-title">Import BIND zone file</h2>
                <button 
                  type="button" 
                  className="aws-modal-close" 
                  onClick={() => {
                    setImportModalOpen(false);
                    setImportFile(null);
                    setImportResult(null);
                    setImportError(null);
                  }}
                >
                  ×
                </button>
              </div>
              <div className="aws-modal-body">
                {importError && (
                  <div className="aws-alert aws-alert-error">
                    <div className="alert-content">
                      <strong>Import Error</strong>
                      <p>{importError}</p>
                    </div>
                  </div>
                )}

                {importResult && (
                  <div className="aws-alert aws-alert-success">
                    <div className="alert-content">
                      <strong>Success</strong>
                      <p>{importResult.detail}</p>
                      <ul style={{ paddingLeft: "16px", marginTop: "6px", fontSize: "12px" }}>
                        <li>Created records: {importResult.created_records}</li>
                        <li>Updated records: {importResult.updated_records}</li>
                      </ul>
                    </div>
                  </div>
                )}

                <p className="import-description">
                  Upload a standard BIND zone file (commonly named <code>db.yourdomain</code> or <code>yourdomain.zone</code>). 
                  The parser will read standard resource records (A, AAAA, CNAME, TXT, MX, NS, SRV, CAA) and import them into this hosted zone.
                </p>

                <div className="aws-form-group file-upload-group" style={{ marginTop: "16px" }}>
                  <label className="aws-form-label">Zone File</label>
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    accept=".txt,.zone,.db,.conf,text/plain"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        setImportFile(e.target.files[0]);
                      }
                    }}
                    required
                  />
                  <div className="custom-file-upload">
                    <button 
                      type="button" 
                      className="aws-button aws-button-secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose file
                    </button>
                    <span className="file-name-display">
                      {importFile ? importFile.name : "No file chosen"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="aws-modal-footer">
                <button 
                  type="button" 
                  className="aws-button aws-button-secondary" 
                  onClick={() => {
                    setImportModalOpen(false);
                    setImportFile(null);
                    setImportResult(null);
                    setImportError(null);
                  }}
                  disabled={importing}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="aws-button aws-button-primary"
                  disabled={importing || !importFile}
                >
                  {importing ? "Importing..." : "Import"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .zone-details-container {
          max-width: 1200px;
          margin: 0 auto;
        }

        .zone-title {
          font-size: 24px;
          font-weight: 700;
        }

        .zone-id-subtitle {
          font-size: 13px;
          color: var(--text-secondary);
        }

        .header-actions {
          display: flex;
          gap: 12px;
        }

        .zone-summary-cards {
          display: grid;
          grid-template-columns: 1fr 1fr 2fr;
          gap: 16px;
          margin: 20px 0;
        }

        .summary-card {
          border: 1px solid var(--border-color);
          background-color: var(--bg-primary);
          padding: 12px 16px;
          display: flex;
          flex-direction: column;
          border-radius: 4px;
        }

        .card-label {
          font-size: 11px;
          font-weight: 700;
          color: var(--text-secondary);
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .summary-val {
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
        }

        .summary-badge {
          align-self: flex-start;
        }

        .comment-val {
          font-weight: 500;
          color: var(--text-secondary);
        }

        .records-panel {
          padding: 20px;
        }

        .records-panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }

        .records-section-title {
          font-size: 16px;
          font-weight: 700;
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

        .filter-dropdown {
          width: 220px;
        }

        .type-select {
          font-size: 13px;
        }

        .mono-text {
          font-family: monospace;
          font-size: 12px;
        }

        .bold-cell {
          font-weight: 700;
        }

        .record-type-tag {
          font-weight: 700;
          background-color: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          padding: 2px 6px;
          font-size: 11px;
          border-radius: 4px;
        }

        .routing-policy-text {
          font-size: 13px;
        }

        .set-id-label {
          color: var(--text-secondary);
          font-size: 11px;
          font-weight: bold;
        }

        .value-cell {
          max-width: 400px;
          white-space: pre-wrap;
          word-break: break-all;
        }

        .alias-value-box {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .alias-tag {
          font-size: 11px;
          font-weight: 700;
          background-color: rgba(236, 114, 17, 0.1);
          color: var(--btn-primary-bg);
          border: 1px solid var(--btn-primary-bg);
          padding: 0px 4px;
          border-radius: 3px;
          text-transform: uppercase;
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

        /* Modal styling overrides */
        .export-modal {
          max-width: 650px;
        }

        .export-format-toggles {
          display: flex;
          gap: 8px;
          margin-top: 6px;
        }

        .format-toggle-btn {
          flex: 1;
          background-color: var(--bg-secondary);
          border: 1px solid var(--border-color-dark);
          color: var(--text-secondary);
          padding: 8px 12px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
          border-radius: 4px;
          transition: all 0.1s;
        }

        .format-toggle-btn.active {
          background-color: var(--btn-primary-bg);
          border-color: var(--btn-primary-bg);
          color: #ffffff;
        }

        .export-textarea {
          font-size: 11.5px;
          line-height: 1.4;
          background-color: var(--bg-secondary);
        }

        .export-spinner-box {
          display: flex;
          align-items: center;
          gap: 8px;
          height: 100px;
          justify-content: center;
          border: 1px solid var(--border-color);
          background-color: var(--bg-secondary);
          color: var(--text-secondary);
          font-size: 13px;
        }

        .export-hint {
          font-size: 11px;
          color: var(--text-secondary);
          margin-top: 4px;
        }

        .import-description {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.6;
        }

        .custom-file-upload {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 6px;
        }

        .file-name-display {
          font-size: 13px;
          color: var(--text-primary);
          font-style: italic;
        }

        .action-btn {
          border-radius: 20px;
        }

        .delete-btn {
          color: var(--error-color);
          border-color: var(--error-color);
        }

        .delete-btn:hover:not(:disabled) {
          background-color: rgba(239, 68, 68, 0.05);
        }
      `}</style>
    </div>
  );
}
