"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function ShortcutsHelpModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore shortcuts if user is typing in input/textarea
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) {
        return;
      }

      // Show/hide help modal on '?' (shift + /)
      if (e.key === "?") {
        setIsOpen(prev => !prev);
        setLastKey(null);
        return;
      }

      // Escape closes modal
      if (e.key === "Escape") {
        setIsOpen(false);
        setLastKey(null);
        return;
      }

      // Handle sequence keys
      if (e.key === "g") {
        setLastKey("g");
        // Reset key after 1 second if no follow up key is pressed
        const timer = setTimeout(() => setLastKey(null), 1000);
        return () => clearTimeout(timer);
      }

      if (lastKey === "g") {
        if (e.key === "h") {
          router.push("/hostedzones");
        } else if (e.key === "d") {
          router.push("/dashboard");
        } else if (e.key === "c") {
          router.push("/hostedzones/create");
        }
        setLastKey(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lastKey, router]);

  if (!isOpen) return null;

  return (
    <div className="aws-modal-overlay shortcuts-overlay" onClick={() => setIsOpen(false)}>
      <div className="aws-modal shortcuts-modal" onClick={(e) => e.stopPropagation()}>
        <div className="aws-modal-header">
          <h2 className="aws-modal-title">Keyboard Shortcuts</h2>
          <button className="aws-modal-close" onClick={() => setIsOpen(false)}>×</button>
        </div>
        <div className="aws-modal-body">
          <div className="shortcuts-grid">
            <div className="shortcut-row">
              <span className="keys-box"><kbd>?</kbd></span>
              <span className="shortcut-desc">Show / hide this shortcuts menu</span>
            </div>
            <div className="shortcut-row">
              <span className="keys-box"><kbd>Esc</kbd></span>
              <span className="shortcut-desc">Close any modal / dialog</span>
            </div>
            <div className="shortcut-row">
              <span className="keys-box"><kbd>g</kbd> then <kbd>d</kbd></span>
              <span className="shortcut-desc">Go to Dashboard</span>
            </div>
            <div className="shortcut-row">
              <span className="keys-box"><kbd>g</kbd> then <kbd>h</kbd></span>
              <span className="shortcut-desc">Go to Hosted Zones list</span>
            </div>
            <div className="shortcut-row">
              <span className="keys-box"><kbd>g</kbd> then <kbd>c</kbd></span>
              <span className="shortcut-desc">Go to Create Hosted Zone page</span>
            </div>
          </div>
        </div>
        <div className="aws-modal-footer">
          <button className="aws-button aws-button-secondary" onClick={() => setIsOpen(false)}>
            Close
          </button>
        </div>
      </div>

      <style jsx>{`
        .shortcuts-overlay {
          background-color: rgba(0, 0, 0, 0.5);
        }

        .shortcuts-modal {
          max-width: 450px;
        }

        .shortcuts-grid {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .shortcut-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px dashed var(--border-color);
          padding-bottom: 8px;
        }

        .shortcut-row:last-child {
          border-bottom: none;
          padding-bottom: 0;
        }

        .keys-box {
          display: flex;
          gap: 4px;
          align-items: center;
        }

        kbd {
          background-color: var(--bg-tertiary);
          border: 1px solid var(--border-color-dark);
          color: var(--text-primary);
          border-radius: 4px;
          box-shadow: 0 1px 1px rgba(0, 0, 0, 0.1);
          font-family: inherit;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 6px;
          text-transform: uppercase;
        }

        .shortcut-desc {
          font-size: 13px;
          color: var(--text-secondary);
        }
      `}</style>
    </div>
  );
}
