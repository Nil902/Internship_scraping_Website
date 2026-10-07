import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../api/client';

export default function AIMatchPublic() {
  const { isAuthenticated } = useContext(AuthContext);
  const [matches, setMatches] = useState([]);
  const [selectedField, setSelectedField] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [studentName, setStudentName] = useState('Student');

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    setError('');
    const fetchMatches = async () => {
      try {
        const res = await api.get('/student/matches', { field: selectedField !== 'All' ? selectedField : undefined });
        if (isMounted && res) {
          setMatches(res.matches || []);
          if (res.student_name) setStudentName(res.student_name);
        }
      } catch (err) {
        if (isMounted) setError(err.message || 'Could not load matches.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchMatches();
    return () => { isMounted = false; };
  }, [isAuthenticated, selectedField]);

  // If user is not logged in, show the clean prompt to sign in
  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex flex-col items-center justify-center px-6 py-20 text-center bg-surface-2 w-full">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-surface-3">
          <div className="w-16 h-16 rounded-2xl bg-accent-light text-accent mx-auto flex items-center justify-center mb-6">
            <span className="material-symbols-rounded text-[32px]">auto_awesome</span>
          </div>
          
          <h1 className="font-display font-bold text-[26px] text-primary mb-3 leading-snug">
            Sign in to view your matches
          </h1>
          
          <p className="text-text-md text-[15px] mb-8 leading-relaxed">
            Compare your profile with open internships by skills, interests, major, and preferred location. Create an account or sign in to get started.
          </p>
          
          <div className="flex flex-col gap-3">
            <Link
              to="/signup"
              className="w-full bg-primary text-white py-3.5 rounded-xl font-bold text-[15px] hover:bg-primary-light shadow-md transition-all active:scale-95"
            >
              Create an Account
            </Link>
            <Link
              to="/signin"
              className="w-full bg-surface-2 text-text-hi py-3.5 rounded-xl font-bold text-[15px] hover:bg-surface-3 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // If user is logged in, show the interactive AI Matcher
  return (
    <div className="w-full min-h-[calc(100vh-68px)] bg-surface-2 px-6 md:px-10 xl:px-16 py-10 max-w-container-max mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-2 bg-accent-light text-accent px-3 py-1 rounded-full text-xs font-bold mb-2">
            <span className="material-symbols-rounded text-sm">auto_awesome</span>
            Profile match explorer
          </div>
          <h1 className="font-display font-bold text-[28px] text-primary">
            Matches for {studentName}
          </h1>
          <p className="text-text-md text-[15px]">
            Ranked opportunities matching your field of study, skills, and preferences.
          </p>
          <p className="text-text-lo text-[12px] mt-1">Fit scores are indicators based on shared profile details, not hiring predictions.</p>
        </div>

        {/* Field Filter */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          <span className="text-xs font-bold uppercase tracking-wider text-text-lo">Field:</span>
          <select
            value={selectedField}
            onChange={(e) => setSelectedField(e.target.value)}
            className="bg-white border border-surface-3 rounded-xl text-sm font-medium px-3.5 py-2 text-text-hi focus:outline-none focus:ring-2 focus:ring-primary/20 shadow-sm cursor-pointer"
          >
            <option value="All">All Fields</option>
            <option value="Computer Science">Computer Science & IT</option>
            <option value="Business">Business, Finance & Banking</option>
            <option value="Marketing">Marketing & Communications</option>
            <option value="Design">Design & Multimedia</option>
            <option value="NGO & Non-Profit">NGO & Non-Profit</option>
            <option value="Healthcare">Healthcare & Pharmacy</option>
            <option value="Legal">Legal & Governance</option>
          </select>
        </div>
      </div>


      {/* Results */}
      {loading ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-card">
          <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-text-md">Comparing your profile with open internships...</p>
        </div>
      ) : error ? (
        <div role="alert" className="bg-white rounded-3xl p-10 text-center shadow-card"><h3 className="font-display font-bold text-lg text-text-hi mb-2">Matches are unavailable</h3><p className="text-sm text-text-md">{error}</p></div>
      ) : matches.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-card">
          <span className="material-symbols-rounded text-5xl text-text-lo mb-3 inline-block">search_off</span>
          <h3 className="font-display font-bold text-lg text-text-hi mb-1">No matches for this filter</h3>
          <p className="text-sm text-text-md max-w-sm mx-auto mb-6">
            Try switching to "All Fields" to see more opportunities tailored to you.
          </p>
          <button
            onClick={() => setSelectedField('All')}
            className="bg-primary text-white text-xs font-semibold px-5 py-2.5 rounded-xl hover:bg-primary-light transition-colors"
          >
            Show All Matches
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map((m) => (
            <div
              key={m.id}
              className="bg-white rounded-3xl p-6 sm:p-7 shadow-card hover:shadow-card-hover transition-all border border-surface-3 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 group"
            >
              <div className="flex items-start gap-5">
                {/* Match Score Ring */}
                <div className="w-16 h-16 rounded-2xl bg-accent-light text-accent flex flex-col items-center justify-center shrink-0 border border-accent/20">
                  <span className="font-display font-extrabold text-[18px] leading-tight">{m.score}%</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Match</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="font-display font-bold text-[18px] text-text-hi group-hover:text-primary transition-colors">
                      {m.title}
                    </h3>
                    <span className="text-xs font-semibold bg-surface-2 text-text-lo px-2.5 py-0.5 rounded-md">
                      {m.field}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap text-sm text-text-md font-medium">
                    <span className="font-semibold text-text-hi">{m.company}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-text-lo text-xs">
                      <span className="material-symbols-rounded text-[13px]">location_on</span>
                      {m.location}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-success-bg text-success font-bold text-xs">
                      <span className="material-symbols-rounded text-[13px]">payments</span>
                      {m.stipend}
                    </span>
                  </div>

                  <p className="text-xs text-text-lo leading-relaxed max-w-xl">
                    <span className="font-semibold text-accent">Why matched:</span> {m.reason}
                  </p>


                  {/* Skill tags */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {m.tags.map((t) => (
                      <span key={t} className="text-[11px] font-medium bg-surface-2 text-text-md px-2.5 py-1 rounded-lg">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 self-end md:self-center shrink-0">
                <Link
                  to={`/internships/${m.id}`}
                  className="bg-primary text-white text-sm font-semibold px-6 py-2.5 rounded-xl hover:bg-primary-light transition-all shadow-sm active:scale-95"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
