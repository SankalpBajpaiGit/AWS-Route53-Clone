"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "../../../../utils/api";

interface HostedZone {
  id: string;
  name: string;
  type: string;
}

export default function CreateDNSRecord() {
  const { zoneId } = useParams();
  const router = useRouter();

  const [zone, setZone] = useState<HostedZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState("");
  const [type, setType] = useState("A");
  const [ttl, setTtl] = useState(300);
  const [values, setValues] = useState("");
  const [isAlias, setIsAlias] = useState(false);
  const [aliasTarget, setAliasTarget] = useState("");
  
  // Routing policies
  const [routingPolicy, setRoutingPolicy] = useState("SIMPLE");
  const [setIdentifier, setSetIdentifier] = useState("");
  const [weight, setWeight] = useState<number>(100);
  const [failoverType, setFailoverType] = useState("PRIMARY");
  const [geolocationCountry, setGeolocationCountry] = useState("Default");
  const [healthCheckId, setHealthCheckId] = useState("");

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadZone() {
      try {
        const zoneData = await api.get(`/hosted-zones/${zoneId}`);
        setZone(zoneData);
      } catch (err: any) {
        setError(err.message || "Failed to load hosted zone.");
      } finally {
        setLoading(false);
      }
    }
    loadZone();
  }, [zoneId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic Validations
    if (!isAlias && !values.trim()) {
      setError("At least one value is required.");
      return;
    }
    if (isAlias && !aliasTarget.trim()) {
      setError("Alias target is required.");
      return;
    }

    if (routingPolicy !== "SIMPLE" && !setIdentifier.trim()) {
      setError("A Set Identifier is required for non-simple routing policies.");
      return;
    }

    setSubmitting(true);

    // Prepare payload values
    // Split values by newlines or commas
    const valueList = isAlias 
      ? [] 
      : values.split("\n").map(v => v.trim()).filter(v => v.length > 0);

    const payload: any = {
      name: name.trim() || "@",
      type,
      ttl: isAlias ? 0 : Number(ttl),
      values: valueList,
      routing_policy: routingPolicy,
      is_alias: isAlias,
      alias_target: isAlias ? aliasTarget.trim() : null,
      set_identifier: routingPolicy !== "SIMPLE" ? setIdentifier.trim() : null,
      weight: routingPolicy === "WEIGHTED" ? Number(weight) : null,
      failover_type: routingPolicy === "FAILOVER" ? failoverType : null,
      geolocation_country: routingPolicy === "GEOLOCATION" ? geolocationCountry : null,
      health_check_id: healthCheckId.trim() || null
    };

    try {
      await api.post(`/hosted-zones/${zoneId}/records`, payload);
      router.push(`/hostedzones/${zoneId}`);
    } catch (err: any) {
      setError(err.message || "Failed to create DNS record.");
      setSubmitting(false);
    }
  };

  // Helper placeholder for standard record types to make input friendly
  const getValuePlaceholder = () => {
    if (type === "A") return "192.0.2.1\n192.0.2.2";
    if (type === "AAAA") return "2001:db8::1";
    if (type === "CNAME") return "server.example.com";
    if (type === "TXT") return '"v=spf1 include:_spf.google.com ~all"';
    if (type === "MX") return "10 mail1.example.com\n20 mail2.example.com";
    if (type === "NS") return "ns1.awsdns.com.\nns2.awsdns.org.";
    if (type === "SRV") return "10 5 5060 sipserver.example.com";
    if (type === "CAA") return '0 issue "amazon.com"';
    return "Enter target values (one per line)";
  };

  return (
    <div className="create-record-container">
      {/* Breadcrumbs */}
      <div className="aws-breadcrumbs">
        <Link href="/dashboard">Route 53</Link>
        <span className="aws-breadcrumbs-separator"></span>
        <Link href="/hostedzones">Hosted zones</Link>
        <span className="aws-breadcrumbs-separator"></span>
        {zone && <Link href={`/hostedzones/${zoneId}`}>{zone.name}</Link>}
        <span className="aws-breadcrumbs-separator"></span>
        <span>Create record</span>
      </div>

      {/* Page Title */}
      <div className="aws-panel-header">
        <h1 className="record-title">Create record</h1>
      </div>

      {error && (
        <div className="aws-alert aws-alert-error">
          <div className="alert-content">
            <strong>Error creating record</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {zone && (
        <form onSubmit={handleSubmit} className="record-form">
          <div className="aws-panel form-panel">
            <h2 className="form-panel-title">Record routing configuration</h2>

            <div className="form-inputs-row">
              {/* Record Name */}
              <div className="aws-form-group flex-1">
                <label className="aws-form-label" htmlFor="record-name">Record name</label>
                <div className="name-input-group">
                  <input 
                    type="text" 
                    id="record-name"
                    className="aws-input name-input"
                    placeholder="www"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={submitting}
                  />
                  <span className="domain-suffix-label">.{zone.name}</span>
                </div>
                <span className="aws-form-description">
                  Enter the subdomain. Leave blank to configure root zone apex record (like <code>{zone.name}</code>).
                </span>
              </div>

              {/* Record Type */}
              <div className="aws-form-group flex-1">
                <label className="aws-form-label" htmlFor="record-type">Record type</label>
                <select 
                  id="record-type"
                  className="aws-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  disabled={submitting}
                >
                  <option value="A">A - Routes traffic to an IPv4 address</option>
                  <option value="AAAA">AAAA - Routes traffic to an IPv6 address</option>
                  <option value="CNAME">CNAME - Routes traffic to another domain name</option>
                  <option value="TXT">TXT - Text record (used for verification/SPF)</option>
                  <option value="MX">MX - Routes mail to a mail server</option>
                  <option value="NS">NS - Name servers for the zone</option>
                  <option value="SRV">SRV - Service locator record</option>
                  <option value="CAA">CAA - Certification Authority Authorization</option>
                </select>
              </div>
            </div>

            <div className="form-inputs-row">
              {/* Alias Toggle */}
              <div className="aws-form-group flex-1">
                <label className="aws-form-label">Alias</label>
                <span className="aws-form-description">
                  Route traffic to an AWS resource (e.g. S3 bucket, CloudFront, ALB) or another Route 53 record.
                </span>
                <div className="alias-toggle-buttons">
                  <button 
                    type="button"
                    className={`toggle-btn ${!isAlias ? "active" : ""}`}
                    onClick={() => setIsAlias(false)}
                    disabled={submitting}
                  >
                    No
                  </button>
                  <button 
                    type="button"
                    className={`toggle-btn ${isAlias ? "active" : ""}`}
                    onClick={() => setIsAlias(true)}
                    disabled={submitting}
                  >
                    Yes
                  </button>
                </div>
              </div>

              {/* TTL (only visible if not alias) */}
              {!isAlias && (
                <div className="aws-form-group flex-1">
                  <label className="aws-form-label" htmlFor="record-ttl">TTL (Seconds)</label>
                  <span className="aws-form-description">
                    Time to live - the amount of time that a DNS resolver caches this record.
                  </span>
                  <input 
                    type="number" 
                    id="record-ttl"
                    className="aws-input"
                    value={ttl}
                    onChange={(e) => setTtl(Number(e.target.value))}
                    disabled={submitting}
                    min={0}
                    required
                  />
                </div>
              )}
            </div>

            {/* Target Value or Alias Target */}
            {isAlias ? (
              <div className="aws-form-group">
                <label className="aws-form-label" htmlFor="alias-target">Alias target</label>
                <span className="aws-form-description">
                  Enter the AWS resource endpoint or another record in this zone. Example: <code>s3-website-us-east-1.amazonaws.com</code>
                </span>
                <input 
                  type="text" 
                  id="alias-target"
                  className="aws-input"
                  placeholder="s3-website-us-east-1.amazonaws.com"
                  value={aliasTarget}
                  onChange={(e) => setAliasTarget(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            ) : (
              <div className="aws-form-group">
                <label className="aws-form-label" htmlFor="record-value">Value</label>
                <span className="aws-form-description">
                  Enter one target per line (IP addresses, hostnames, strings, etc.)
                </span>
                <textarea 
                  id="record-value"
                  className="aws-textarea mono-textarea"
                  rows={4}
                  placeholder={getValuePlaceholder()}
                  value={values}
                  onChange={(e) => setValues(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
            )}

            {/* Routing Policy */}
            <div className="aws-form-group" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "20px" }}>
              <label className="aws-form-label" htmlFor="routing-policy">Routing policy</label>
              <span className="aws-form-description">
                Choose how Route 53 responds to DNS queries.
              </span>
              <select 
                id="routing-policy"
                className="aws-select"
                value={routingPolicy}
                onChange={(e) => setRoutingPolicy(e.target.value)}
                disabled={submitting}
              >
                <option value="SIMPLE">Simple routing - standard single/multi IP response</option>
                <option value="WEIGHTED">Weighted routing - route traffic based on weights</option>
                <option value="FAILOVER">Failover routing - active-passive routing based on health</option>
                <option value="GEOLOCATION">Geolocation routing - route based on client location</option>
              </select>
            </div>

            {/* Dynamic Routing Policy Subforms */}
            {routingPolicy !== "SIMPLE" && (
              <div className="policy-subform-box">
                <h3 className="subform-title">Routing policy settings</h3>
                
                <div className="form-inputs-row">
                  {/* Set Identifier */}
                  <div className="aws-form-group flex-1">
                    <label className="aws-form-label" htmlFor="set-id">Set ID</label>
                    <span className="aws-form-description">
                      Unique identifier to distinguish this record in the set. Example: <code>us-east-1-server</code>
                    </span>
                    <input 
                      type="text" 
                      id="set-id"
                      className="aws-input"
                      placeholder="e.g. primary-server"
                      value={setIdentifier}
                      onChange={(e) => setSetIdentifier(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>

                  {/* Weighted routing options */}
                  {routingPolicy === "WEIGHTED" && (
                    <div className="aws-form-group flex-1">
                      <label className="aws-form-label" htmlFor="record-weight">Weight (0-255)</label>
                      <span className="aws-form-description">
                        Higher weights route proportionally more queries. Enter a value from 0 to 255.
                      </span>
                      <input 
                        type="number" 
                        id="record-weight"
                        className="aws-input"
                        value={weight}
                        onChange={(e) => setWeight(Number(e.target.value))}
                        disabled={submitting}
                        min={0}
                        max={255}
                        required
                      />
                    </div>
                  )}

                  {/* Failover routing options */}
                  {routingPolicy === "FAILOVER" && (
                    <div className="aws-form-group flex-1">
                      <label className="aws-form-label" htmlFor="failover-type">Failover type</label>
                      <span className="aws-form-description">
                        Primary hosts receive traffic when healthy. Secondary receives when primary fails.
                      </span>
                      <select 
                        id="failover-type"
                        className="aws-select"
                        value={failoverType}
                        onChange={(e) => setFailoverType(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="PRIMARY">PRIMARY</option>
                        <option value="SECONDARY">SECONDARY</option>
                      </select>
                    </div>
                  )}

                  {/* Geolocation routing options */}
                  {routingPolicy === "GEOLOCATION" && (
                    <div className="aws-form-group flex-1">
                      <label className="aws-form-label" htmlFor="geolocation-country">Location / Region</label>
                      <span className="aws-form-description">
                        Route clients from this country or region to this endpoint.
                      </span>
                      <select 
                        id="geolocation-country"
                        className="aws-select"
                        value={geolocationCountry}
                        onChange={(e) => setGeolocationCountry(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="Default">Default (Catch-all)</option>
                        <option value="US">United States (US)</option>
                        <option value="IN">India (IN)</option>
                        <option value="CA">Canada (CA)</option>
                        <option value="GB">United Kingdom (GB)</option>
                        <option value="EU">Europe (Continent)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Health Check Association (mocked input) */}
                <div className="aws-form-group" style={{ marginTop: "12px" }}>
                  <label className="aws-form-label" htmlFor="health-check-id">Health check association ID - <i>optional</i></label>
                  <span className="aws-form-description">
                    Check resources health before routing queries to them. Recommended for Failover policies.
                  </span>
                  <input 
                    type="text" 
                    id="health-check-id"
                    className="aws-input"
                    placeholder="e.g. hc-0123456789abcdef"
                    value={healthCheckId}
                    onChange={(e) => setHealthCheckId(e.target.value)}
                    disabled={submitting}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="form-actions">
            <Link href={`/hostedzones/${zoneId}`} className="aws-button aws-button-secondary">
              Cancel
            </Link>
            <button 
              type="submit" 
              className="aws-button aws-button-primary"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create record"}
            </button>
          </div>
        </form>
      )}

      <style jsx>{`
        .create-record-container {
          max-width: 900px;
          margin: 0 auto;
        }

        .record-title {
          font-size: 24px;
          font-weight: 700;
        }

        .form-panel {
          padding: 24px;
        }

        .form-panel-title {
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 20px;
          border-bottom: 1px solid var(--border-color);
          padding-bottom: 8px;
        }

        .form-inputs-row {
          display: flex;
          gap: 20px;
        }

        @media (max-width: 768px) {
          .form-inputs-row {
            flex-direction: column;
            gap: 0;
          }
        }

        .flex-1 {
          flex: 1;
        }

        .name-input-group {
          display: flex;
          align-items: center;
          background-color: var(--bg-secondary);
          border: 1px solid var(--btn-sec-border);
          border-radius: 4px;
          overflow: hidden;
        }

        .name-input {
          border: none;
          border-radius: 0;
          flex: 1;
        }

        .name-input:focus {
          box-shadow: none;
        }

        .domain-suffix-label {
          padding: 0 12px;
          font-size: 13px;
          font-weight: 700;
          color: var(--text-secondary);
          background-color: var(--bg-tertiary);
          border-left: 1px solid var(--border-color);
          height: 32px;
          display: flex;
          align-items: center;
        }

        .alias-toggle-buttons {
          display: flex;
          gap: 8px;
          margin-top: 6px;
        }

        .toggle-btn {
          width: 80px;
          background-color: var(--bg-secondary);
          border: 1px solid var(--btn-sec-border);
          color: var(--text-secondary);
          padding: 6px 12px;
          font-weight: 700;
          cursor: pointer;
          border-radius: 4px;
          transition: all 0.1s;
        }

        .toggle-btn.active {
          background-color: var(--btn-primary-bg);
          border-color: var(--btn-primary-bg);
          color: #ffffff;
        }

        .mono-textarea {
          font-family: monospace;
          font-size: 12.5px;
          line-height: 1.5;
        }

        .policy-subform-box {
          background-color: var(--bg-secondary);
          border: 1px solid var(--border-color);
          padding: 16px;
          margin-top: 16px;
          border-radius: 4px;
        }

        .subform-title {
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 12px;
          color: var(--text-primary);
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
