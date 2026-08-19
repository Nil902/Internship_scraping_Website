import { Outlet } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';

export default function AdminLayout() {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-2">
      <AdminSidebar />
      <div className="flex-grow overflow-y-auto">
        <Outlet />
      </div>
    </div>
  );
}
