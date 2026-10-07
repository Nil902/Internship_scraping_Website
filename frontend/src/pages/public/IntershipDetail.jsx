import { useState, useEffect, useContext } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { api } from '../../api/client';
import { AuthContext } from '../../context/AuthContext';

export default function InternshipDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [internship, setInternship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [applied, setApplied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    const fetchDetail = async () => {
      try {
        const data = await api.get(`/internships/${id}`);
        if (isMounted) setInternship(data);
      } catch (err) {
        if (isMounted) setError(err.message || 'Internship not found');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDetail();
    return () => { isMounted = false; };
  }, [id]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.get('/student/applications').then(items => {
      const record = items.find(item => item.listing_id === Number(id));
      setSaved(record?.status === 'saved');
      setApplied(!!record && record.status !== 'saved');
    }).catch(() => {});
  }, [id, isAuthenticated]);

  const requireAccount = () => {
    if (isAuthenticated) return false;
    navigate('/signin', { state: { message: 'Sign in to track this internship.' } });
    return true;
  };

  const handleApply = async () => {
    if (requireAccount()) return;
    setActionError(''); setActionBusy(true);
    try {
      await api.post('/student/applications', { listing_id: parseInt(id), status: 'applied' });
      setApplied(true);
      setSaved(false);
    } catch (err) {
      setActionError(err.message);
    } finally { setActionBusy(false); }
  };

  const handleSave = async () => {
    if (requireAccount()) return;
    setActionError(''); setActionBusy(true);
    try {
      if (saved) await api.delete(`/student/applications/${id}`);
      else await api.post('/student/applications', { listing_id: parseInt(id), status: 'saved' });
      setSaved(!saved);
    } catch (err) {
      setActionError(err.message);
    } finally { setActionBusy(false); }
  };

  const getInitials = (name) => {
    return (name || 'IK')
      .split(' ')
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  if (loading) {
    return (
      <div className="w-full min-h-[calc(100vh-68px)] bg-surface-2 flex items-center justify-center p-12">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-text-md text-sm font-medium">Loading internship details...</p>
        </div>
      </div>
    );
  }

  if (error || !internship) {
    return (
      <div className="w-full min-h-[calc(100vh-68px)] bg-surface-2 flex items-center justify-center p-6 text-center">
        <div className="bg-white rounded-2xl p-10 shadow-card max-w-md w-full">
          <span className="material-symbols-rounded text-5xl text-error mb-3 inline-block">error_outline</span>
          <h2 className="font-display font-bold text-xl text-text-hi mb-2">Listing Not Found</h2>
          <p className="text-text-md text-sm mb-6">The internship you are looking for may have expired or been removed.</p>
          <Link
            to="/internships"
            className="inline-block bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-primary-light transition-all shadow-sm"
          >
            Browse All Internships
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-68px)] bg-surface-2">
      <div className="w-full px-6 md:px-10 xl:px-16 py-8 max-w-container-max mx-auto">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-[13px] text-text-lo mb-8">
          <Link to="/internships" className="hover:text-primary transition-colors flex items-center gap-1.5 font-medium">
            <span className="material-symbols-rounded text-[16px]">arrow_back</span>
            Back to Listings
          </Link>
          <span className="text-surface-3">›</span>
          <span>{internship.field || 'General'}</span>
          <span className="text-surface-3">›</span>
          <span className="text-text-hi font-semibold truncate max-w-xs">{internship.title}</span>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-8">
          {/* Main Left Column */}
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-2xl p-8 shadow-card">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="w-16 h-16 rounded-2xl bg-surface-2 border border-surface-3 flex items-center justify-center text-primary font-display font-bold text-[22px] flex-shrink-0 overflow-hidden shadow-sm">
                    {internship.source === 'Telegram' ? (
                      <span className="material-symbols-rounded text-blue-500 text-[36px]">send</span>
                    ) : (
                      <span>{getInitials(internship.company)}</span>
                    )}
                  </div>
                  <div>
                    <h1 className="font-display font-bold text-[24px] md:text-[28px] text-text-hi leading-tight">
                      {internship.title}
                    </h1>
                    <p className="text-text-md text-[15px] mt-1 flex items-center gap-2">
                      <span>{internship.company}</span>
                      <span>·</span>
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-rounded text-[14px]">location_on</span>
                        {internship.location || 'Location unspecified'}
                      </span>
                    </p>
                  </div>
                </div>


                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    onClick={handleSave}
                    disabled={actionBusy || applied}
                    aria-label={saved ? 'Remove bookmark' : 'Save internship'}
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all ${
                      saved ? 'bg-primary text-white' : 'bg-surface-2 text-text-md hover:text-primary hover:bg-primary-pale'
                    }`}
                  >
                    <span className="material-symbols-rounded text-[22px]">
                      {saved ? 'bookmark' : 'bookmark_border'}
                    </span>
                  </button>
                  {/^(https?):\/\//.test(internship.link || '') ? (
                    <a
                      href={internship.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-none px-7 py-3 rounded-xl font-semibold text-[14px] bg-primary text-white hover:bg-primary-light hover:shadow-lg transition-all flex items-center justify-center gap-2 shadow-md"
                    >
                      Apply on {internship.source || 'Original Site'}
                      <span className="material-symbols-rounded text-[16px]">open_in_new</span>
                    </a>
                  ) : <span className="text-sm text-text-lo">Application link unavailable</span>}
                </div>
              </div>
              {actionError && <p role="alert" className="text-error text-sm mt-4">{actionError}</p>}

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mt-6 pt-6 border-t border-surface-2">
                {internship.source && (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-accent-light text-accent border border-accent/20">
                    <span className="material-symbols-rounded text-[14px]">public</span>
                    Source: {internship.source}
                  </span>
                )}
                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-surface-2 text-text-md">
                  <span className="material-symbols-rounded text-[14px]">schedule</span>
                  {internship.duration || 'Flexible / Unspecified'}
                </span>

                <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold ${
                  internship.stipend ? 'bg-success-bg text-success' : 'bg-surface-2 text-text-lo'
                }`}>
                  <span className="material-symbols-rounded text-[14px]">payments</span>
                  {internship.stipend || (internship.paid === true ? 'Paid (Undisclosed)' : (internship.paid === false ? 'Unpaid' : 'Stipend Undisclosed'))}
                </span>

                <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-info-bg text-info">
                  <span className="material-symbols-rounded text-[14px]">location_on</span>
                  {internship.location || 'Location unspecified'}
                </span>

                {internship.date_added && (
                  <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold bg-surface-2 text-text-lo ml-auto">
                    <span className="material-symbols-rounded text-[14px]">calendar_today</span>
                    Posted: {new Date(internship.date_added).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
              </div>
            </div>

            {/* Description Card */}
            <div className="bg-white rounded-2xl p-8 shadow-card space-y-6">
              <div>
                <h2 className="font-display font-bold text-[18px] text-text-hi mb-3">About the Role</h2>
                <p className="text-text-md text-[15px] leading-relaxed whitespace-pre-line">
                  {internship.description || 'Description not provided. Check the original posting for role details.'}
                </p>
              </div>

              <div className="pt-4 border-t border-surface-2">
                <h2 className="font-display font-bold text-[18px] text-text-hi mb-3">Requirements & Skills</h2>
                <p className="text-text-md text-[15px] leading-relaxed whitespace-pre-line">
                  {internship.requirements || 'Check the original source listing for specific requirements.'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Sidebar: Details Summary */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-card space-y-5">
              <h3 className="font-display font-bold text-[16px] text-text-hi border-b border-surface-2 pb-3">
                Overview
              </h3>

              <div className="space-y-4 text-[14px]">
                <div className="flex justify-between">
                  <span className="text-text-lo">Source</span>
                  <span className="font-semibold text-text-hi">{internship.source || 'Direct Posting'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-lo">Field</span>
                  <span className="font-semibold text-text-hi">{internship.field || 'General'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-lo">Location</span>
                  <span className="font-semibold text-text-hi">{internship.location || 'Location unspecified'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-lo">Duration</span>
                  <span className="font-semibold text-text-hi">{internship.duration || 'Flexible / Unspecified'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-lo">Stipend</span>
                  <span className="font-semibold text-text-hi">{internship.stipend || 'Undisclosed / Negotiable'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-lo">Posted Date</span>
                  <span className="font-semibold text-text-hi">
                    {internship.date_added
                      ? new Date(internship.date_added).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                      : 'Recent'}
                  </span>
                </div>
              </div>


              <div className="pt-4 border-t border-surface-2">
                {/^(https?):\/\//.test(internship.link || '') ? (
                  <a
                    href={internship.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-primary text-white py-3 rounded-xl font-semibold text-[14px] hover:bg-primary-light transition-all shadow-sm flex items-center justify-center gap-2 text-center"
                  >
                    <span>Apply on {internship.source || 'Original Site'}</span>
                    <span className="material-symbols-rounded text-[16px]">open_in_new</span>
                  </a>
                ) : <p className="text-sm text-text-md">No application link was provided for this listing.</p>}
                <button onClick={handleApply} disabled={applied || actionBusy} className="w-full mt-3 border border-primary text-primary py-3 rounded-xl font-semibold text-[14px] hover:bg-primary-pale disabled:opacity-50">
                  {applied ? 'Tracked as applied' : 'Mark as applied in my tracker'}
                </button>
                <p className="text-xs text-text-lo mt-2">This records your progress only. Applications are submitted on the original site.</p>
              </div>
            </div>


            <div className="bg-accent-light border border-accent/20 rounded-2xl p-6 shadow-sm">
              <p className="text-[13px] text-text-md leading-relaxed">Check your profile based matches to see how this role fits your skills.</p>
              <Link to="/ai-match" className="text-primary text-sm font-semibold mt-2 inline-block">Explore matches →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
