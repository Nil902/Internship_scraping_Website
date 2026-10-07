import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

const FIELDS = ['Computer Science', 'Business', 'Marketing', 'Design', 'NGO & Non-Profit', 'Healthcare', 'Legal'];
const DURATIONS = ['Any', '1–3 Months', '3–6 Months', '6+ Months'];
const LOCATIONS = ['Phnom Penh', 'Siem Reap', 'Remote'];
const STIPENDS = ['Any', 'Paid Only', 'Unpaid Only'];
const PER_PAGE = 12;

export default function BrowseInternship() {
  const [search, setSearch] = useState('');
  const [selectedFields, setSelectedFields] = useState([]);
  const [duration, setDuration] = useState('Any');
  const [selectedLocations, setSelectedLocations] = useState([]);
  const [stipend, setStipend] = useState('Any');
  const [sort, setSort] = useState('newest');

  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const toggleField = (f) => setSelectedFields(p => p.includes(f) ? p.filter(x => x !== f) : [...p, f]);
  const toggleLocation = (l) => setSelectedLocations(p => p.includes(l) ? p.filter(x => x !== l) : [...p, l]);
  const clearAll = () => {
    setSearch('');
    setSelectedFields([]);
    setDuration('Any');
    setSelectedLocations([]);
    setStipend('Any');
    setPage(1);
  };

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [search, selectedFields, selectedLocations, duration, stipend, sort]);

  // Fetch from backend API whenever filters or page change
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');

    const fetchListings = async () => {
      try {
        const params = {
          search: search || undefined,
          field: selectedFields.length > 0 ? selectedFields : undefined,
          location: selectedLocations.length > 0 ? selectedLocations : undefined,
          duration: duration !== 'Any' ? duration : undefined,
          paid: stipend !== 'Any' ? stipend : undefined,
          sort,
          page,
          limit: PER_PAGE,
        };

        const res = await api.get('/internships', params);
        if (isMounted) {
          setListings(res.items || []);
          setTotal(res.total || 0);
          setTotalPages(res.total_pages || 1);
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load internships.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    const timer = setTimeout(fetchListings, 200);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [search, selectedFields, selectedLocations, duration, stipend, sort, page]);

  const getInitials = (name) => {
    return (name || 'IK')
      .split(' ')
      .map(w => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  // Generate page numbers to display (show max 5 page buttons)
  const getPageNumbers = () => {
    const pages = [];
    let start = Math.max(1, page - 2);
    let end = Math.min(totalPages, start + 4);
    start = Math.max(1, end - 4);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  return (
    <div className="flex flex-col lg:flex-row w-full min-h-[calc(100vh-68px)]">
      {/* ── Sidebar Filters ── */}
      <aside className="w-72 xl:w-80 flex-shrink-0 bg-white border-r border-surface-3 p-6 hidden lg:block sticky top-[68px] h-[calc(100vh-68px)] overflow-y-auto">
        <div className="flex justify-between items-center mb-5">
          <span className="font-display font-bold text-[18px] text-primary">Filters</span>
          <button onClick={clearAll} className="text-[12px] text-text-lo hover:text-error transition-colors">
            Clear All
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-2">
          <span className="material-symbols-rounded absolute left-3 top-1/2 -translate-y-1/2 text-[18px] text-text-lo pointer-events-none">
            search
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search internships…"
            className="w-full bg-surface-2 border-0 rounded-lg pl-10 pr-3 py-2.5 text-[14px] text-text-hi placeholder:text-text-lo focus:ring-2 focus:ring-primary/20 focus:bg-white transition-all outline-none"
          />
        </div>

        {/* Filter Groups */}
        {[
          { title: 'FIELD', items: FIELDS, type: 'checkbox', value: selectedFields, toggle: toggleField },
          { title: 'LOCATION', items: LOCATIONS, type: 'checkbox', value: selectedLocations, toggle: toggleLocation },
        ].map((group) => (
          <div key={group.title}>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-text-lo mb-3 mt-6">
              {group.title}
            </h3>
            <div className="flex flex-col gap-2">
              {group.items.map((item) => (
                <label key={item} className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={group.value.includes(item)}
                    onChange={() => group.toggle(item)}
                    className="w-4 h-4 text-primary rounded focus:ring-primary/20 accent-primary cursor-pointer"
                  />
                  <span className="text-[14px] text-text-md group-hover:text-text-hi transition-colors">
                    {item}
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}

        {/* Duration Radio */}
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-text-lo mb-3 mt-6">
            DURATION
          </h3>
          <div className="flex flex-col gap-2">
            {DURATIONS.map((d) => (
              <label key={d} className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="duration"
                  value={d}
                  checked={duration === d}
                  onChange={() => setDuration(d)}
                  className="w-4 h-4 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
                />
                <span className="text-[14px] text-text-md group-hover:text-text-hi transition-colors">
                  {d}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Stipend Radio */}
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-widest text-text-lo mb-3 mt-6">
            STIPEND
          </h3>
          <div className="flex flex-col gap-2">
            {STIPENDS.map((s) => (
              <label key={s} className="flex items-center gap-2.5 cursor-pointer group">
                <input
                  type="radio"
                  name="stipend"
                  value={s}
                  checked={stipend === s}
                  onChange={() => setStipend(s)}
                  className="w-4 h-4 text-primary focus:ring-primary/20 accent-primary cursor-pointer"
                />
                <span className="text-[14px] text-text-md group-hover:text-text-hi transition-colors">
                  {s}
                </span>
              </label>
            ))}
          </div>
        </div>
      </aside>

      {/* ── Main Listings Area ── */}
      <main className="flex-1 p-6 xl:p-8 overflow-y-auto">
        <details className="lg:hidden bg-white rounded-2xl shadow-card p-4 mb-6">
          <summary className="font-semibold text-primary cursor-pointer flex items-center gap-2"><span className="material-symbols-rounded text-lg">tune</span>Search and filter internships</summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
            <label className="text-xs font-semibold text-text-md">Search
              <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Title, company, keyword" className="block w-full mt-1 border border-surface-3 rounded-xl px-3 py-2.5 text-sm" />
            </label>
            <label className="text-xs font-semibold text-text-md">Field
              <select value={selectedFields[0] || ''} onChange={e => setSelectedFields(e.target.value ? [e.target.value] : [])} className="block w-full mt-1 border border-surface-3 rounded-xl px-3 py-2.5 text-sm"><option value="">All fields</option>{FIELDS.map(value => <option key={value}>{value}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-text-md">Location
              <select value={selectedLocations[0] || ''} onChange={e => setSelectedLocations(e.target.value ? [e.target.value] : [])} className="block w-full mt-1 border border-surface-3 rounded-xl px-3 py-2.5 text-sm"><option value="">All locations</option>{LOCATIONS.map(value => <option key={value}>{value}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-text-md">Duration
              <select value={duration} onChange={e => setDuration(e.target.value)} className="block w-full mt-1 border border-surface-3 rounded-xl px-3 py-2.5 text-sm">{DURATIONS.map(value => <option key={value}>{value}</option>)}</select>
            </label>
            <label className="text-xs font-semibold text-text-md">Stipend
              <select value={stipend} onChange={e => setStipend(e.target.value)} className="block w-full mt-1 border border-surface-3 rounded-xl px-3 py-2.5 text-sm">{STIPENDS.map(value => <option key={value}>{value}</option>)}</select>
            </label>
            <button onClick={clearAll} className="self-end rounded-xl bg-surface-2 px-3 py-2.5 text-sm font-semibold text-primary">Clear filters</button>
          </div>
        </details>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="font-display font-bold text-[22px] text-primary">Internship Listings</h1>
            <p className="text-text-lo text-[13px] mt-0.5">
              {loading ? 'Searching opportunities...' : `${total} active opportunities — Page ${page} of ${totalPages}`}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[13px] text-text-lo">Sort by:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-white border border-surface-3 rounded-lg text-[13px] text-text-hi px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer shadow-sm"
            >
              <option value="newest">Newest Added</option>
              <option value="deadline">Deadline (Soonest)</option>
              <option value="company">Company Name</option>
            </select>
          </div>
        </div>

        {/* Listings Grid / Loading / Empty */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, n) => (
              <div key={n} className="bg-white rounded-2xl p-5 shadow-card animate-pulse space-y-4">
                <div className="w-10 h-10 bg-surface-3 rounded-xl" />
                <div className="h-5 bg-surface-3 rounded w-3/4" />
                <div className="h-4 bg-surface-3 rounded w-1/2" />
                <div className="h-4 bg-surface-3 rounded w-full pt-4" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="bg-white rounded-2xl p-10 text-center shadow-card my-6">
            <h3 className="font-display font-bold text-lg text-text-hi mb-2">Listings are unavailable</h3>
            <p className="text-sm text-text-md mb-5">{error}</p>
            <button onClick={() => window.location.reload()} className="bg-primary text-white text-sm font-semibold px-5 py-2.5 rounded-xl">Try again</button>
          </div>
        ) : listings.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-card my-6">
            <span className="material-symbols-rounded text-5xl text-text-lo mb-3 inline-block">
              search_off
            </span>
            <h3 className="font-display font-bold text-lg text-text-hi mb-1">No internships found</h3>
            <p className="text-sm text-text-md max-w-sm mx-auto mb-6">
              Try adjusting your search keywords or clearing some filters to see more results.
            </p>
            <button
              onClick={clearAll}
              className="bg-primary text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-primary-light transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {listings.map((internship) => (
                <Link
                  key={internship.id}
                  to={`/internships/${internship.id}`}
                  className="bg-white rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-all duration-200 cursor-pointer flex flex-col relative group"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      {/* Company identity */}
                      <div className="w-11 h-11 rounded-xl bg-surface-2 border border-surface-3 flex items-center justify-center text-primary font-bold text-[14px] overflow-hidden flex-shrink-0 group-hover:border-primary/30 transition-all">
                        {internship.source === 'Telegram' ? (
                          <span className="material-symbols-rounded text-blue-500 text-[24px]">send</span>
                        ) : (
                          <span>{getInitials(internship.company)}</span>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display font-bold text-[16px] text-text-hi group-hover:text-primary transition-colors leading-snug line-clamp-1">
                          {internship.title}
                        </h3>
                        <p className="text-text-md text-[13px] line-clamp-1">{internship.company}</p>
                      </div>
                    </div>
                  </div>

                  {/* Tags & Metadata */}
                  <div className="flex gap-2 flex-wrap mb-4">
                    {internship.source && (
                      <span className="bg-accent-light text-accent text-[11px] px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-bold">
                        <span className="material-symbols-rounded text-[13px]">
                          {internship.source === 'Telegram' ? 'send' : 'public'}
                        </span>
                        {internship.source}
                      </span>
                    )}
                    <span className="bg-surface-2 text-text-md text-[11px] px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-medium">
                      <span className="material-symbols-rounded text-[13px]">location_on</span>
                      {internship.location || 'Unspecified'}
                    </span>
                    <span className="bg-surface-2 text-text-md text-[11px] px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-medium">
                      <span className="material-symbols-rounded text-[13px]">schedule</span>
                      {internship.duration || 'Flexible'}
                    </span>
                    {internship.date_added && (
                      <span className="bg-surface-2 text-text-lo text-[11px] px-2.5 py-0.5 rounded-lg flex items-center gap-1 font-medium ml-auto">
                        <span className="material-symbols-rounded text-[13px]">calendar_today</span>
                        {(() => {
                          try {
                            const d = new Date(internship.date_added);
                            const now = new Date();
                            const diff = Math.floor((now - d) / (1000 * 60 * 60 * 24));
                            if (diff === 0) return 'Today';
                            if (diff === 1) return '1d ago';
                            if (diff < 30) return `${diff}d ago`;
                            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                          } catch {
                            return 'Recent';
                          }
                        })()}
                      </span>
                    )}
                  </div>

                  {/* Bottom Row: Stipend & Action */}
                  <div className="mt-auto pt-3 border-t border-surface-2 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className={`material-symbols-rounded text-[16px] ${internship.stipend ? 'text-success' : 'text-text-lo'}`}>
                        payments
                      </span>
                      <span className={`text-[13px] font-bold ${internship.stipend ? 'text-text-hi' : 'text-text-lo font-medium'}`}>
                        {internship.stipend || (internship.paid === true ? 'Paid (Undisclosed)' : (internship.paid === false ? 'Unpaid' : 'Stipend Undisclosed'))}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-primary font-semibold text-[13px] group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-0.5">
                        View Details
                        <span className="material-symbols-rounded text-[16px]">chevron_right</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* ── Pagination Controls ── */}
            {totalPages > 1 && (
              <nav className="flex items-center justify-center gap-1.5 mt-8 pt-6 border-t border-surface-2" aria-label="Pagination">
                {/* Previous */}
                <button
                  onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page === 1}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] font-medium rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-text-md hover:bg-surface-2 hover:text-primary"
                >
                  <span className="material-symbols-rounded text-[16px]">chevron_left</span>
                  Prev
                </button>

                {/* Page Numbers */}
                {getPageNumbers()[0] > 1 && (
                  <>
                    <button
                      onClick={() => { setPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="w-9 h-9 rounded-lg text-[13px] font-semibold transition-colors text-text-md hover:bg-surface-2"
                    >
                      1
                    </button>
                    {getPageNumbers()[0] > 2 && (
                      <span className="text-text-lo text-[13px] px-1">…</span>
                    )}
                  </>
                )}
                {getPageNumbers().map(p => (
                  <button
                    key={p}
                    onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className={`w-9 h-9 rounded-lg text-[13px] font-semibold transition-colors ${
                      p === page
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-text-md hover:bg-surface-2 hover:text-primary'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                {getPageNumbers()[getPageNumbers().length - 1] < totalPages && (
                  <>
                    {getPageNumbers()[getPageNumbers().length - 1] < totalPages - 1 && (
                      <span className="text-text-lo text-[13px] px-1">…</span>
                    )}
                    <button
                      onClick={() => { setPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="w-9 h-9 rounded-lg text-[13px] font-semibold transition-colors text-text-md hover:bg-surface-2"
                    >
                      {totalPages}
                    </button>
                  </>
                )}

                {/* Next */}
                <button
                  onClick={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  disabled={page === totalPages}
                  className="inline-flex items-center gap-1 px-3 py-2 text-[13px] font-medium rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed text-text-md hover:bg-surface-2 hover:text-primary"
                >
                  Next
                  <span className="material-symbols-rounded text-[16px]">chevron_right</span>
                </button>
              </nav>
            )}
          </>
        )}
      </main>
    </div>
  );
}
