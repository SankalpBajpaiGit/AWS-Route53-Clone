"use client";

import MockedPage from "../../components/UI/MockedPage";

export default function TrafficPolicies() {
  return (
    <MockedPage 
      title="Traffic policies"
      description="Traffic flow lets you create complex routing policies (weighted, latency, failover, geolocation) visually using simple diagrams, and save them as traffic policies."
      comingSoonFeatures={[
        "Visual policy designer mapping",
        "Geoproximity & IP-based routing support",
        "Policy version control and rollback",
        "AWS CloudFormation template generation"
      ]}
    />
  );
}
