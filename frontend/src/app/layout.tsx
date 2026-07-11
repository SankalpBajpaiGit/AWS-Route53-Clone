"use client";

import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider, useAuth } from "../context/AuthContext";
import TopNav from "../components/Layout/TopNav";
import Sidebar from "../components/Layout/Sidebar";
import ShortcutsHelpModal from "../components/UI/ShortcutsHelpModal";

const inter = Inter({ subsets: ["latin"] });

function MainLayoutContent({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading AWS Console...</p>
        <style jsx>{`
          .loading-screen {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100vh;
            background-color: var(--bg-secondary);
            color: var(--text-secondary);
          }
          .spinner {
            width: 40px;
            height: 40px;
            border: 4px solid var(--border-color);
            border-top: 4px solid var(--btn-primary-bg);
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 16px;
          }
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // If user is not logged in, render child pages (e.g. login) without navbars
  if (!user) {
    return <main className="full-width-main">{children}</main>;
  }

  return (
    <div className="app-container">
      <TopNav />
      <div className="app-workspace">
        <Sidebar />
        <main className="app-main-content">
          {children}
        </main>
      </div>
      <ShortcutsHelpModal />

      <style jsx>{`
        .app-container {
          display: flex;
          flex-direction: column;
          min-height: 100vh;
        }

        .app-workspace {
          display: flex;
          flex: 1;
          margin-top: var(--nav-height);
        }

        .app-main-content {
          flex: 1;
          margin-left: var(--sidebar-width);
          padding: 24px 40px;
          background-color: var(--bg-secondary);
          min-height: calc(100vh - var(--nav-height));
          overflow-y: auto;
        }

        @media (max-width: 768px) {
          .app-main-content {
            margin-left: 0;
            padding: 16px;
          }
        }
      `}</style>
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <title>AWS Route 53 Console</title>
        <meta name="description" content="Mocked AWS Route 53 domain name system dashboard." />
      </head>
      <body className={inter.className}>
        <AuthProvider>
          <MainLayoutContent>{children}</MainLayoutContent>
        </AuthProvider>
      </body>
    </html>
  );
}
