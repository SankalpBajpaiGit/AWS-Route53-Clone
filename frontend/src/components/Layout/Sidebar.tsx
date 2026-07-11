"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const pathname = usePathname();

  const menuItems = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>
        </svg>
      )
    },
    {
      name: "Hosted zones",
      path: "/hostedzones",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/>
        </svg>
      )
    },
    {
      name: "Traffic policies",
      path: "/trafficpolicies",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M13 16H5v-6h8v6zm9-3c0-2.21-1.79-4-4-4h-3v8h3c2.21 0 4-1.79 4-4zm-14-7h8v2H8V6zm0 12h8v2H8v-2z"/>
        </svg>
      )
    },
    {
      name: "Health checks",
      path: "/healthchecks",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
        </svg>
      )
    },
    {
      name: "Resolver",
      path: "/resolver",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
        </svg>
      )
    },
    {
      name: "Profiles",
      path: "/profiles",
      icon: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      )
    }
  ];

  return (
    <aside className="aws-sidebar">
      <div className="sidebar-header">
        Route 53
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const isActive = pathname.startsWith(item.path);
          return (
            <Link
              key={item.name}
              href={item.path}
              className={`sidebar-link ${isActive ? "active" : ""}`}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span className="sidebar-link-text">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <style jsx>{`
        .aws-sidebar {
          width: var(--sidebar-width);
          background-color: var(--bg-primary);
          border-right: 1px solid var(--border-color);
          position: fixed;
          top: var(--nav-height);
          bottom: 0;
          left: 0;
          z-index: 90;
          display: flex;
          flex-direction: column;
          padding-top: 16px;
        }

        .sidebar-header {
          padding: 8px 24px;
          font-size: 15px;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: 0.25px;
          margin-bottom: 12px;
        }

        .sidebar-nav {
          display: flex;
          flex-direction: column;
        }

        .sidebar-link {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 24px;
          color: var(--text-secondary);
          text-decoration: none;
          font-weight: 500;
          border-left: 3px solid transparent;
          transition: all 0.15s ease;
        }

        .sidebar-link:hover {
          background-color: var(--bg-secondary);
          color: var(--text-primary);
          text-decoration: none;
        }

        .sidebar-link.active {
          color: var(--text-primary);
          background-color: var(--bg-tertiary);
          border-left-color: var(--btn-primary-bg);
          font-weight: 700;
        }

        .sidebar-link-icon {
          display: flex;
          align-items: center;
          color: inherit;
        }

        .sidebar-link-text {
          font-size: 13.5px;
        }
      `}</style>
    </aside>
  );
}
