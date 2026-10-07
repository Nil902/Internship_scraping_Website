import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export default function VerificationQueue() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);

  const loadQueue = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.get('/admin/verifications');
      setQueue(data || []);
    } catch (err) {
      setError(err.message || 'Could not load the review queue. Try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQueue();
  }, []);

  const handleAction = async (id, actionType) => {
    if (actionType === 'reject' && !window.confirm('Are you sure you want to reject this verification?')) {
      return;
    }
    try {
      setProcessingId(id);
      setError('');
      await api.post(`/admin/verifications/${id}/action`, { action: actionType });
      setQueue(previous => previous.filter(item => item.id !== id));
    } catch (err) {
      setError(err.message || 'Could not process this listing. Try again.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="w-full px-6 md:px-10 xl:px-16 py-10">
      <div className="mb-8">
        <h1 className="font-display font-bold text-[26px] text-primary mb-1">Verification Queue</h1>
        <p className="text-text-md text-[15px]">Review imported listings before they appear in public search.</p>
      </div>

      {error && <div role="alert" className="mb-6 rounded-xl bg-error-bg px-4 py-3 text-sm text-error">{error}</div>}

      <div className="bg-white rounded-2xl shadow-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-text-lo">Loading verification requests...</p>
          </div>
        ) : queue.length === 0 ? (
          <div className="p-12 text-center text-text-lo">
            <span className="material-symbols-rounded text-4xl mb-2 inline-block text-success">check_circle</span>
            <p className="text-sm font-semibold text-text-hi">All caught up!</p>
            <p className="text-xs mt-1">No pending verification items in the queue.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-surface-2 bg-surface-2/40">
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Organization / Title</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Type</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Submitted</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo">Original post</th>
                  <th className="py-3.5 px-6 text-[11px] font-bold uppercase tracking-wider text-text-lo text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-2">
                {queue.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-2/40 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-sm text-text-hi">{item.company}</p>
                      <p className="text-xs text-text-lo mt-1">{item.title}</p>
                    </td>
                    <td className="py-4 px-6 text-sm">
                      <span className="bg-surface-2 px-2.5 py-1 rounded-md text-xs font-medium text-text-md">
                        {item.type}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-text-lo">{item.submitted}</td>
                    <td className="py-4 px-6 text-sm text-text-md font-medium">
                      {/^(https?):\/\//.test(item.doc || '') ? <a href={item.doc} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Open source ↗</a> : 'No source link'}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/admin/internships?edit=${item.id}`} className="text-primary hover:bg-primary-pale px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors">Edit details</Link>
                        <button
                          onClick={() => handleAction(item.id, 'approve')}
                          disabled={processingId === item.id}
                          className="bg-success text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold hover:opacity-90 shadow-sm transition-all flex items-center gap-1"
                        >
                          <span className="material-symbols-rounded text-sm">check</span>
                          Approve
                        </button>
                        <button
                          onClick={() => handleAction(item.id, 'reject')}
                          disabled={processingId === item.id}
                          className="bg-surface-2 text-text-md hover:text-error hover:bg-error-bg px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        >
                          Reject
                        </button>
                      </div>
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
