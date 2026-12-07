import { useState } from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "./AdminSidebar";
import AdminTopBar from "./AdminTopBar";
import "../admin.css";

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-shell">
      {/* Sidebar Navigation */}
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Workspace */}
      <div className="admin-main">
        <AdminTopBar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

