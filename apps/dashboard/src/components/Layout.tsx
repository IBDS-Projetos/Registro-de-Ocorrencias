import type { ReactNode } from 'react';
import { useDashboard } from '../hooks/useDashboard';

interface LayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
}

export function Layout({ sidebar, children }: LayoutProps) {
  const { sidebarHidden } = useDashboard();

  return (
    <>
      <div className={`app-layout ${sidebarHidden ? 'sidebar-hidden' : ''}`}>
        {sidebar}
        <div className="main-content">
          <div id="appContent">{children}</div>
        </div>
      </div>
      <style>{`
        .app-layout.sidebar-hidden .sidebar {
          transform: translateX(-100%);
        }
        .app-layout.sidebar-hidden .main-content {
          margin-left: 0;
          width: 100%;
        }
      `}</style>
    </>
  );
}
