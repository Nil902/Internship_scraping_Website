import { useState, useEffect } from 'react';
import { api } from '../../api/client';

export default function ManageInternship() {
  const [internships, setInternships] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    field: 'Computer Science',
    location: 'Phnom Penh',
    duration: '3 Months',
    stipend: '$200 / mo',
    deadline: '',
    description: '',
    requirements: ''
  });

  const loadListings = async () => {
    try {
      setLoading(true);
      const data = await api.get('/admin/internships', { search });
      setInternships(data || []);
    } catch (err) {
      console.error('Failed to load listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadListings, 200);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this listing from the database?")) {
      try {
        await api.delete(`/internships/${id}`);
        setInternships(prev => prev.filter(item => item.id !== id));
      } catch (err) {
        alert(err.message || "Failed to delete listing");
      }
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await api.post('/internships', {
        ...formData,
        paid: formData.stipend.toLowerCase() !== 'unpaid',
        deadline: formData.deadline || undefined
      });
      setInternships([created, ...internships]);
      setIsModalOpen(false);
      setFormData({
        title: '',
        company: '',
        field: 'Computer Science',
        location: 'Phnom Penh',
        duration: '3 Months',
        stipend: '$200 / mo',
        deadline: '',
        description: '',
        requirements: ''
      });
    } catch (err) {
      alert(err.message || 'Failed to create listing');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full px-6 md:px-10 xl:px-16 py-10 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-[26px] text-primary mb-1">Manage Internships</h1>
          <p className="text-text-md text-[15px]">Create, review, and manage live database internship listings.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-primary text-white font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-primary-light transition-all flex items-center gap-2 shadow-sm self-start md:self-auto active:scale-95"
        >
          <span className="material-symbols-rounded text-lg">add</span>
          Add Listing
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-card mb-6">
        <div className="relative">
          <span className="material-symbols-rounded absolute left-3.5 top-1/2 -translate-y-1/2 text-text-lo text-lg">
            search
          </span>
          <input
            type="text"
            placeholder="Search by role title or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-surface-2 border-0 rounded-xl pl-10 pr-4 py-2.5 text-sm text-text-hi placeholder:text-text-lo focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all outline-none"
          />
        </div>
      </div>

      {/* Listings Table */}
      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-text-lo">Loading database listings...</p>
          </div>
        ) : internships.length === 0 ? (
          <div className="p-12 text-center">
            <span className="material-symbols-rounded text-4xl text-text-lo mb-2">work_off</span>
            <p className="text-sm text-text-hi font-medium">No listings found</p>
            <p className="text-xs text-text-lo mt-1">Click "Add Listing" to create your first opportunity.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-2 bg-surface-2/50">
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Title & Company</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Field</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Location</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Stipend</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-2">
                {internships.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-2/40 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-sm text-text-hi">{item.title}</p>
                      <p className="text-xs text-text-lo mt-0.5">{item.company}</p>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-xs font-medium text-text-md bg-surface-2 px-2.5 py-1 rounded-md">
                        {item.field || 'General'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-text-md">{item.location || 'Phnom Penh'}</td>
                    <td className="py-4 px-6 text-sm font-semibold text-text-hi">{item.stipend || 'Unpaid'}</td>
                    <td className="py-4 px-6 text-right">
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-text-lo hover:text-error hover:bg-error-bg rounded-lg transition-colors"
                        title="Delete listing"
                      >
                        <span className="material-symbols-rounded text-lg">delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modal for Adding New Internship ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative my-8 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-surface-2">
              <h2 className="font-display font-bold text-xl text-primary">Post New Internship</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-text-lo hover:text-text-hi transition-colors p-1 rounded-lg hover:bg-surface-2"
              >
                <span className="material-symbols-rounded text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                  Job Title *
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Frontend Developer Intern" 
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                    Company Name *
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. Wing Fintech" 
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                    Field of Study
                  </label>
                  <select 
                    value={formData.field}
                    onChange={(e) => setFormData({ ...formData, field: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                  >
                    <option value="Computer Science">Computer Science</option>
                    <option value="Business">Business & Finance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Design">Design</option>
                    <option value="Engineering">Engineering</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                    Location
                  </label>
                  <select 
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                  >
                    <option value="Phnom Penh">Phnom Penh</option>
                    <option value="Siem Reap">Siem Reap</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                    Stipend
                  </label>
                  <input 
                    type="text" 
                    placeholder="e.g. $250 / mo" 
                    value={formData.stipend}
                    onChange={(e) => setFormData({ ...formData, stipend: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                  Application Deadline
                </label>
                <input 
                  type="date" 
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-surface-2">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-text-md hover:bg-surface-2 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={saving}
                  className="bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-primary-light transition-all shadow-md active:scale-95"
                >
                  {saving ? 'Publishing...' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}