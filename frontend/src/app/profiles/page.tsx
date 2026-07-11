"use client";

import MockedPage from "../../components/UI/MockedPage";

export default function Profiles() {
  return (
    <MockedPage 
      title="Profiles"
      description="Route 53 Profiles lets you create central DNS configurations (like resolver rules, private hosted zones, and DNS Firewall rules) and share them with multiple VPCs in your AWS Organization."
      comingSoonFeatures={[
        "AWS Resource Access Manager (RAM) sharing",
        "VPC Profile association wizards",
        "Inherited private DNS configuration views",
        "Central security compliance policy audits"
      ]}
    />
  );
}
