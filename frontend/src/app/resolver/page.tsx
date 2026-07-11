"use client";

import MockedPage from "../../components/UI/MockedPage";

export default function Resolver() {
  return (
    <MockedPage 
      title="Resolver"
      description="Route 53 Resolver acts as a recursive DNS server for your hybrid networks. It supports inbound and outbound endpoints to route DNS queries between VPCs and on-premises networks."
      comingSoonFeatures={[
        "Inbound / Outbound Resolver rule mapping",
        "Resolver Query Logging configuration",
        "DNS Firewall rule settings",
        "VPC network attachment wizards"
      ]}
    />
  );
}
