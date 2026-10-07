import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';

const emptyForm = { title: '', company: '', field: 'General', location: '', duration: '', paid: null, stipend: '', link: '', deadline: '', description: '', requirements: '' };

export default function ManageInternship() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [internships, setInternships] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const openEdit = (item) => {
    setEditingId(item.id);
    setFormError('');
    setFormData({ title: item.title || '', company: item.company || '', field: item.field || 'General', location: item.location || '', duration: item.duration || '', paid: item.paid, stipend: item.stipend || '', link: item.link || '', deadline: item.deadline || '', description: item.description || '', requirements: item.requirements || '' });
    setIsModalOpen(true);
  };

  useEffect(() => {
    const editId = Number(searchParams.get('edit'));
    const item = internships.find(listing => listing.id === editId);
    if (item) {
      openEdit(item);
      setSearchParams({}, { replace: true });
    }
  }, [internships, searchParams, setSearchParams]);

  const openCreate = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setFormError('');
    setIsModalOpen(true);
  };

  const loadListings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.get('/admin/internships', { search });
      setInternships(data || []);
    } catch (err) {
      setError(err.message || 'Could not load listings. Try again.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(loadListings, 200);
    return () => clearTimeout(timer);
  }, [loadListings]);

  const handleDelete = async (id) => {
    if (window.confirm("Archive this listing so it is no longer public?")) {
      try {
        await api.delete(`/internships/${id}`);
        setInternships(prev => prev.map(item => item.id === id ? { ...item, is_active: false, review_status: 'archived' } : item));
      } catch (err) {
        setError(err.message || 'Could not archive listing. Try again.');
      }
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        ...formData,
        location: formData.location || null,
        duration: formData.duration || null,
        stipend: formData.stipend || null,
        deadline: formData.deadline || null
      };
      const saved = editingId ? await api.patch(`/internships/${editingId}`, payload) : await api.post('/internships', payload);
      setInternships(previous => editingId ? previous.map(item => item.id === editingId ? saved : item) : [saved, ...previous]);
      setIsModalOpen(false);
      setEditingId(null);
      setFormData(emptyForm);
    } catch (err) {
      setFormError(err.message || 'Could not save listing. Check the details and try again.');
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
          onClick={openCreate}
          className="bg-primary text-white font-semibold text-sm px-5 py-2.5 rounded-xl hover:bg-primary-light transition-all flex items-center gap-2 shadow-sm self-start md:self-auto active:scale-95"
        >
          <span className="material-symbols-rounded text-lg">add</span>
          Add Listing
        </button>
      </div>

      {error && <div role="alert" className="mb-6 rounded-xl bg-error-bg px-4 py-3 text-sm text-error">{error}</div>}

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
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Status</th>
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
                    <td className="py-4 px-6 text-sm text-text-md">{item.location || 'Unspecified'}</td>
                    <td className="py-4 px-6 text-sm font-semibold text-text-hi">{item.stipend || (item.paid === false ? 'Unpaid' : 'Undisclosed')}</td>
                    <td className="py-4 px-6 text-xs font-semibold text-text-md capitalize">{item.review_status === 'approved' && item.is_active ? 'Active' : item.review_status}</td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <button onClick={() => openEdit(item)} className="p-1.5 text-text-lo hover:text-primary hover:bg-primary-pale rounded-lg transition-colors" title="Edit listing" aria-label={`Edit ${item.title}`}>
                        <span className="material-symbols-rounded text-lg">edit</span>
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 text-text-lo hover:text-error hover:bg-error-bg rounded-lg transition-colors"
                        title="Archive listing"
                        aria-label={`Archive ${item.title}`}
                        disabled={item.review_status === 'archived'}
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
              <h2 className="font-display font-bold text-xl text-primary">{editingId ? 'Edit Internship' : 'Post New Internship'}</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-text-lo hover:text-text-hi transition-colors p-1 rounded-lg hover:bg-surface-2"
              >
                <span className="material-symbols-rounded text-xl">close</span>
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-4 text-left">
              {formError && <div role="alert" className="rounded-xl bg-error-bg px-4 py-3 text-sm text-error">{formError}</div>}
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
                    <option value="General">General</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Business">Business & Finance</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Design">Design</option>
                    <option value="Engineering">Engineering</option>
                    <option value="NGO & Non-Profit">NGO & Non-Profit</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Legal">Legal</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5">
                    Location
                  </label>
                  <input type="text" placeholder="e.g. Phnom Penh or Remote"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
                  />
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo">Duration
                  <input type="text" placeholder="e.g. 3 Months" value={formData.duration} onChange={e => setFormData({ ...formData, duration: e.target.value })} className="block w-full mt-1.5 px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm font-normal normal-case border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none" />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo">Payment
                  <select value={formData.paid === null ? '' : String(formData.paid)} onChange={e => setFormData({ ...formData, paid: e.target.value === '' ? null : e.target.value === 'true' })} className="block w-full mt-1.5 px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm font-normal normal-case border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none">
                    <option value="">Undisclosed</option><option value="true">Paid</option><option value="false">Unpaid</option>
                  </select>
                </label>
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

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="application-link">Original application URL *</label>
                <input id="application-link" type="url" required placeholder="https://company.example/jobs/internship" value={formData.link} onChange={(e) => setFormData({ ...formData, link: e.target.value })} className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="description">Description</label>
                <textarea id="description" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none" />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="requirements">Requirements</label>
                <textarea id="requirements" rows={3} value={formData.requirements} onChange={(e) => setFormData({ ...formData, requirements: e.target.value })} className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none" />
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
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
