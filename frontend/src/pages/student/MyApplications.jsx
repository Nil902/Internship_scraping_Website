import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export default function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchApps = async () => {
      try {
        const data = await api.get('/student/applications');
        if (isMounted) setApplications(data || []);
      } catch (err) {
        console.log('Applications load:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchApps();
    return () => { isMounted = false; };
  }, []);

  const getStatusBadge = (status) => {
    switch (status?.toLowerCase()) {
      case 'interview':
      case 'offer':
        return 'bg-success-bg text-success';
      case 'applied':
      case 'under review':
        return 'bg-info-bg text-info';
      case 'rejected':
        return 'bg-error-bg text-error';
      default:
        return 'bg-surface-3 text-text-md';
    }
  };

  const getInitials = (name) => (name || 'IK').slice(0, 2).toUpperCase();

  return (
    <div className="w-full max-w-container-max mx-auto px-6 md:px-10 xl:px-16 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display font-bold text-[26px] text-primary mb-1">My Applications</h1>
          <p className="text-text-md text-[15px]">Track the real-time status of your internship applications.</p>
        </div>
        <Link
          to="/internships"
          className="inline-flex items-center gap-2 bg-primary text-white font-semibold text-[13px] px-5 py-2.5 rounded-xl hover:bg-primary-light transition-all shadow-sm self-start sm:self-auto"
        >
          <span className="material-symbols-rounded text-[18px]">search</span>
          Browse More
        </Link>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-card">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-sm text-text-lo">Loading your applications...</p>
        </div>
      ) : applications.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-card">
          <span className="material-symbols-rounded text-5xl text-text-lo mb-3 inline-block">work_outline</span>
          <h3 className="font-display font-bold text-lg text-text-hi mb-1">No applications yet</h3>
          <p className="text-sm text-text-md max-w-sm mx-auto mb-6">
            Explore verified internships and submit your first application.
          </p>
          <Link
            to="/internships"
            className="bg-primary text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-primary-light transition-colors"
          >
            Browse Internships
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app.id}
              className="bg-white rounded-2xl p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary-pale text-primary font-bold text-[15px] flex items-center justify-center shrink-0">
                  {getInitials(app.company)}
                </div>
                <div>
                  <h3 className="font-display font-bold text-[16px] text-text-hi">{app.title}</h3>
                  <p className="text-text-md text-[13px]">{app.company} · {app.location || 'Phnom Penh'}</p>
                  <p className="text-text-lo text-[12px] mt-0.5">Applied on {app.saved_at || 'Recent'}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <span className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide ${getStatusBadge(app.status)}`}>
                  {app.status}
                </span>
                <Link
                  to={`/internships/${app.listing_id}`}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}