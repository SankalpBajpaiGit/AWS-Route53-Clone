"use client";

import MockedPage from "../../components/UI/MockedPage";

export default function HealthChecks() {
  return (
    <MockedPage 
      title="Health checks"
      description="Route 53 health checks monitor the health and performance of your web servers, mail servers, and other resources. You can configure DNS failover based on these checks."
      comingSoonFeatures={[
        "HTTP/HTTPS/TCP health monitoring probes",
        "Calculated health check combinations (AND/OR)",
        "Amazon CloudWatch alarm integration",
        "Visual latency graphs and status timeline dashboards"
      ]}
    />
  );
}
