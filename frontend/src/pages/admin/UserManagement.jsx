import { useState, useEffect, useCallback } from 'react';
import { api } from '../../api/client';

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('All Roles');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.get('/admin/users', { search });
      setUsers(data || []);
    } catch (err) {
      setError(err.message || 'Could not load users. Try again.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const toggleSuspend = async (user) => {
    const newStatus = !user.is_active;
    const actionName = newStatus ? 'activate' : 'suspend';
    if (window.confirm(`Are you sure you want to ${actionName} this user account?`)) {
      try {
        await api.patch(`/admin/users/${user.id}/status`, { is_active: newStatus });
        setUsers(previous => previous.map(u => u.id === user.id ? { ...u, is_active: newStatus, status: newStatus ? 'Active' : 'Suspended' } : u));
      } catch (err) {
        setError(err.message || 'Could not update this account. Try again.');
      }
    }
  };

  const filteredUsers = users.filter((u) => {
    return filterRole === 'All Roles' || u.role === filterRole;
  });

  return (
    <div className="w-full px-6 md:px-10 xl:px-16 py-10">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-[26px] text-primary mb-1">User Management</h1>
          <p className="text-text-md text-[15px]">View and manage all registered student and admin accounts.</p>
        </div>
      </div>

      {error && <div role="alert" className="mb-6 rounded-xl bg-error-bg px-4 py-3 text-sm text-error">{error}</div>}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-grow">
          <span className="material-symbols-rounded absolute left-3.5 top-1/2 -translate-y-1/2 text-text-lo text-[20px] pointer-events-none">
            search
          </span>
          <input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-transparent rounded-xl text-[14px] text-text-hi placeholder:text-text-lo focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-card" 
            placeholder="Search by name or email address..." 
            type="text" 
          />
        </div>
        <select 
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="bg-white border border-transparent rounded-xl text-[14px] text-text-hi py-2.5 px-4 focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-card cursor-pointer"
        >
          <option>All Roles</option>
          <option>Student</option>
          <option>Admin</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-text-lo">Loading registered users...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-text-lo">
            <span className="material-symbols-rounded text-4xl mb-2 inline-block">people_outline</span>
            <p className="text-sm font-medium">No users found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-2 bg-surface-2/40">
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Name & Email</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Role</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Institution</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Status</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Joined</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-2">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-surface-2/40 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-sm text-text-hi">{user.name}</p>
                      <p className="text-xs text-text-lo mt-0.5">{user.email}</p>
                    </td>
                    <td className="py-4 px-6 text-sm text-text-md">
                      <span className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                        user.role === 'Admin' ? 'bg-primary-pale text-primary' : 'bg-surface-2 text-text-md'
                      }`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-text-md">{user.university}</td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                        user.is_active ? 'bg-success-bg text-success' : 'bg-error-bg text-error'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${user.is_active ? 'bg-success' : 'bg-error'}`} />
                        {user.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-text-lo">{user.created_at}</td>
                    <td className="py-4 px-6 text-right">
                      <button 
                        onClick={() => toggleSuspend(user)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${
                          user.is_active 
                            ? 'text-error hover:bg-error-bg' 
                            : 'text-success hover:bg-success-bg'
                        }`}
                      >
                        {user.is_active ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
