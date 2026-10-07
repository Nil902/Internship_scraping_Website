import { useState, useEffect } from 'react';
import { api } from '../../api/client';

export default function CreateProfile() {
  const [profile, setProfile] = useState({
    name: '',
    major: '',
    university: '',
    skills: '',
    interests: '',
    availability: 'Available',
    location_preference: 'Phnom Penh'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let isMounted = true;
    const fetchProfile = async () => {
      try {
        const data = await api.get('/student/profile');
        if (isMounted && data) {
          let skillsFormatted = data.skills;
          let interestsFormatted = data.interests;
          try {
            const parsed = JSON.parse(data.skills);
            if (Array.isArray(parsed)) skillsFormatted = parsed.join(', ');
          } catch {
            // Keep string as is
          }
          try {
            const parsed = JSON.parse(data.interests);
            if (Array.isArray(parsed)) interestsFormatted = parsed.join(', ');
          } catch {
            // Keep string as is
          }

          setProfile({
            name: data.name || '',
            major: data.major || '',
            university: data.university || '',
            skills: skillsFormatted || '',
            interests: interestsFormatted || '',
            availability: data.availability || 'Available',
            location_preference: data.location_preference || 'Phnom Penh'
          });
        }
      } catch (err) {
        console.error('Failed to load profile:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProfile();
    return () => { isMounted = false; };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      await api.put('/student/profile', {
        name: profile.name,
        major: profile.major,
        university: profile.university,
        skills: profile.skills,
        interests: profile.interests,
        availability: profile.availability,
        location_preference: profile.location_preference
      });
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-6 md:px-10 py-10">
      <div className="mb-8">
        <h1 className="font-display font-bold text-[26px] text-primary mb-1">
          Student Profile
        </h1>
        <p className="text-text-md text-[15px]">
          Keep your skills and academic background updated to improve your internship matches.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-card">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-sm text-text-lo">Loading profile details...</p>
        </div>
      ) : (
        <form className="space-y-6" onSubmit={handleSubmit}>
          {message && (
            <div className={`p-4 rounded-xl text-xs font-semibold ${
              message.type === 'success' ? 'bg-success-bg text-success' : 'bg-error-bg text-error'
            }`}>
              {message.text}
            </div>
          )}

          {/* Personal Info */}
          <div className="bg-white rounded-2xl p-6 shadow-card space-y-4">
            <h2 className="font-display font-bold text-[18px] text-text-hi mb-4">
              Academic Information
            </h2>
            
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="name">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                required
                placeholder="e.g. Sok Dara"
                className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="major">
                Major
              </label>
              <input
                id="major"
                type="text"
                value={profile.major}
                onChange={(e) => setProfile({ ...profile, major: e.target.value })}
                required
                placeholder="e.g. Computer Science"
                className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="university">University</label>
              <input id="university" type="text" value={profile.university} onChange={(e) => setProfile({ ...profile, university: e.target.value })} placeholder="e.g. Royal University of Phnom Penh" className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="availability">
                  Availability
                </label>
                <select
                  id="availability"
                  value={profile.availability}
                  onChange={(e) => setProfile({ ...profile, availability: e.target.value })}
                  className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all cursor-pointer"
                >
                  <option value="Available Immediately">Available Immediately</option>
                  <option value="Summer 2026">Summer 2026</option>
                  <option value="Part-time (During Semester)">Part-time (During Semester)</option>
                  <option value="Full-time Practicum">Full-time Practicum</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="location">
                  Preferred Location
                </label>
                <select
                  id="location"
                  value={profile.location_preference}
                  onChange={(e) => setProfile({ ...profile, location_preference: e.target.value })}
                  className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all cursor-pointer"
                >
                  <option value="Phnom Penh">Phnom Penh</option>
                  <option value="Siem Reap">Siem Reap</option>
                  <option value="Remote">Remote</option>
                </select>
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="bg-white rounded-2xl p-6 shadow-card space-y-4">
            <h2 className="font-display font-bold text-[18px] text-text-hi mb-4">
              Skills & Tech Stack
            </h2>
            
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="skills">
                Key Skills (comma-separated)
              </label>
              <input
                id="skills"
                type="text"
                value={profile.skills}
                onChange={(e) => setProfile({ ...profile, skills: e.target.value })}
                placeholder="e.g. React, Python, Tailwind CSS, SQL, Figma"
                className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all"
              />
              <p className="text-[11px] text-text-lo mt-1">These skills help rank listings that mention your experience.</p>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-1.5" htmlFor="interests">Career Interests (comma-separated)</label>
              <input id="interests" type="text" value={profile.interests} onChange={e => setProfile({ ...profile, interests: e.target.value })} placeholder="e.g. Product Design, Data Analysis, Community Work" className="w-full px-4 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all" />
              <p className="text-[11px] text-text-lo mt-1">Add the topics or roles you would like to explore.</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-primary text-white font-semibold text-sm py-3.5 rounded-xl hover:bg-primary-light transition-all shadow-md active:scale-95 disabled:opacity-70 flex items-center justify-center gap-2"
          >
            {saving ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </form>
      )}
    </div>
  );
}
