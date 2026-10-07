import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    total_internships: 0,
    active_internships: 0,
    total_students: 0,
    partner_companies: 0,
    pending_verifications: 0,
  });
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchAdminData = async () => {
      try {
        const [statsData, activityData] = await Promise.all([
          api.get('/admin/stats').catch(() => null),
          api.get('/admin/activity').catch(() => []),
        ]);
        if (isMounted) {
          if (statsData) setStats(statsData);
          if (activityData) setActivities(activityData);
        }
      } catch (err) {
        console.error('Admin dashboard load error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchAdminData();
    return () => { isMounted = false; };
  }, []);

  const statCards = [
    { icon: "work", value: stats.active_internships, label: "Active Internships", iconBg: "bg-primary" },
    { icon: "people", value: stats.total_students, label: "Registered Students", iconBg: "bg-accent" },
    { icon: "business", value: stats.partner_companies, label: "Companies with Listings", iconBg: "bg-info" },
    { icon: "pending_actions", value: stats.pending_verifications, label: "Pending Review", iconBg: "bg-warning" },
  ];

  const quickCards = [
    { icon: "work", iconBg: "bg-primary-pale", iconText: "text-primary", title: "Manage Internships", desc: `${stats.total_internships} listings in database`, to: "/admin/internships" },
    { icon: "manage_accounts", iconBg: "bg-accent-light", iconText: "text-accent", title: "User Management", desc: `${stats.total_students} registered accounts`, to: "/admin/users" },
    { icon: "pending_actions", iconBg: "bg-warning-bg", iconText: "text-warning", title: "Verification Queue", desc: `${stats.pending_verifications} pending items`, to: "/admin/verification" },
  ];

  const [scraping, setScraping] = useState(false);

  const [scrapeMsg, setScrapeMsg] = useState(null);

  const handleRunScrapers = async () => {
    setScraping(true);
    setScrapeMsg(null);
    try {
      await api.post('/admin/scrapers/run');
      setScrapeMsg('Automated scraper started in background! Data will refresh shortly.');
    } catch (err) {
      setScrapeMsg('Failed to start scraper: ' + err.message);
    } finally {
      setTimeout(() => setScraping(false), 2000);
    }
  };

  return (
    <div className="w-full px-6 md:px-10 xl:px-16 py-10">
      <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-[26px] text-primary">Admin Dashboard</h1>
          <p className="text-text-md text-[15px] mt-1">Platform overview, live metrics, and real-time database management.</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunScrapers}
            disabled={scraping}
            className="inline-flex items-center gap-2 bg-primary text-white text-xs font-semibold px-4 py-2.5 rounded-xl hover:bg-primary-light transition-all shadow-sm active:scale-95 disabled:opacity-60"
          >
            <span className={`material-symbols-rounded text-[16px] ${scraping ? 'animate-spin' : ''}`}>
              {scraping ? 'sync' : 'cloud_sync'}
            </span>
            {scraping ? 'Crawling Job Portals...' : 'Run Scrapers Now'}
          </button>
        </div>
      </header>

      {scrapeMsg && (
        <div className="mb-6 p-4 rounded-xl bg-info-bg text-info text-xs font-semibold flex items-center gap-2">
          <span className="material-symbols-rounded text-base">info</span>
          {scrapeMsg}
        </div>
      )}


      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {statCards.map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl p-5 shadow-card">
            <div className="flex justify-between items-start mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-text-lo">{stat.label}</span>
              <div className={`w-9 h-9 rounded-xl ${stat.iconBg} text-white flex items-center justify-center`}>
                <span className="material-symbols-rounded text-lg">{stat.icon}</span>
              </div>
            </div>
            <p className="font-display font-bold text-[28px] text-text-hi mt-2 leading-none">
              {loading ? '-' : stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Quick Access Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-10">
        {quickCards.map((card) => (
          <Link
            key={card.to}
            to={card.to}
            className="bg-white rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all flex flex-col group cursor-pointer"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.iconBg} ${card.iconText} mb-4`}>
              <span className="material-symbols-rounded text-[24px]">{card.icon}</span>
            </div>
            <h3 className="font-display font-bold text-[18px] text-text-hi group-hover:text-primary transition-colors mb-1">
              {card.title}
            </h3>
            <p className="text-text-md text-[14px] flex-1">{card.desc}</p>
            <div className="flex justify-end mt-4 text-text-lo group-hover:text-primary group-hover:translate-x-1 transition-all">
              <span className="material-symbols-rounded text-[20px]">chevron_right</span>
            </div>
          </Link>
        ))}
      </div>

      {/* Live Activity Log */}
      <div>
        <h2 className="font-display font-bold text-[18px] text-text-hi mb-4">Recent Activity</h2>
        <div className="bg-white rounded-2xl shadow-card p-6 overflow-x-auto">
          {activities.length === 0 ? (
            <p className="text-sm text-text-lo py-4 text-center">No recent platform activity.</p>
          ) : (
            <table className="w-full min-w-[500px]">
              <thead>
                <tr>
                  {["Action", "Entity", "Time", "Status"].map((col) => (
                    <th key={col} className="text-[11px] uppercase tracking-widest text-text-lo font-bold pb-3 border-b border-surface-3 text-left pr-4">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activities.map((row, idx) => (
                  <tr key={idx} className="border-b border-surface-2 last:border-0">
                    <td className="text-[14px] text-text-hi py-3.5 pr-4 font-medium">{row.action}</td>
                    <td className="text-[14px] text-text-md py-3.5 pr-4">{row.user}</td>
                    <td className="text-[14px] text-text-lo py-3.5 pr-4">{row.time}</td>
                    <td className="py-3.5">
                      <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-success-bg text-success">
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
