import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../api/client';

export default function CVFeedbackPublic() {
  const { isAuthenticated } = useContext(AuthContext);
  const [cvText, setCvText] = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineering Intern');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!cvText.trim() || cvText.trim().length < 20) {
      setError('Please paste at least 20 characters of your CV or resume for an accurate analysis.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const data = await api.post('/student/cv-feedback', {
        cv_text: cvText,
        target_role: targetRole
      });
      setFeedback(data);
    } catch (err) {
      setError(err.message || 'Failed to analyze CV. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSampleLoad = () => {
    setCvText(`Sok Dara
sok.dara@student.edu.kh | +855 12 345 678 | Phnom Penh, Cambodia

EDUCATION:
Royal University of Phnom Penh (RUPP) — Bachelor of Computer Science (Expected 2026)
Relevant Coursework: Data Structures, Web Development, Database Systems, Software Engineering

SKILLS:
Languages & Frameworks: JavaScript, Python, React.js, Tailwind CSS, HTML5, CSS3
Tools & Databases: Git, PostgreSQL, SQLite, VS Code, Figma

PROJECTS:
• InternKH Student Portal: Built full-stack responsive web application using React and FastAPI.
• Cambodian Food Delivery App: Developed frontend UI in React with state management and REST API integration.

ACTIVITIES:
• Volunteer Developer, RUPP Tech Club (2024)`);
    setError(null);
  };

  // If user is not logged in, show the clean prompt to sign in
  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-68px)] flex flex-col items-center justify-center px-6 py-20 text-center bg-surface-2 w-full">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-surface-3">
          <div className="w-16 h-16 rounded-2xl bg-accent-light text-accent mx-auto flex items-center justify-center mb-6">
            <span className="material-symbols-rounded text-[32px]">document_scanner</span>
          </div>
          
          <h1 className="font-display font-bold text-[26px] text-primary mb-3 leading-snug">
            Sign in for CV Feedback
          </h1>
          
          <p className="text-text-md text-[15px] mb-8 leading-relaxed">
            Our AI analyzes your CV against Cambodian internship benchmarks and gives you personalized, actionable improvements before you apply. Sign in to analyze your CV.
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

  // If user is logged in, show the interactive AI CV Reviewer
  return (
    <div className="w-full min-h-[calc(100vh-68px)] bg-surface-2 px-6 md:px-10 xl:px-16 py-10 max-w-container-max mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="inline-flex items-center gap-2 bg-accent-light text-accent px-3 py-1 rounded-full text-xs font-bold mb-2">
          <span className="material-symbols-rounded text-sm">auto_awesome</span>
          Gemini AI Reviewer
        </div>
        <h1 className="font-display font-bold text-[28px] text-primary">
          AI CV & Resume Feedback
        </h1>
        <p className="text-text-md text-[15px]">
          Paste your CV text to get instant scoring, strengths, improvement areas, and missing keywords.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Input Form */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-card border border-surface-3">
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo">
                  Target Internship Role
                </label>
                <button
                  type="button"
                  onClick={handleSampleLoad}
                  className="text-xs text-primary font-semibold hover:underline"
                >
                  Load Sample CV
                </button>
              </div>

              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-surface-2 rounded-xl text-sm border-0 focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
              >
                <option value="Software Engineering Intern">Software Engineering Intern</option>
                <option value="Frontend Developer Intern">Frontend Developer Intern</option>
                <option value="UI/UX Design Intern">UI/UX Design Intern</option>
                <option value="Data Analyst Intern">Data Analyst Intern</option>
                <option value="Marketing Intern">Marketing Intern</option>
                <option value="Business Development Intern">Business Development Intern</option>
              </select>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-text-lo mb-2">
                  Paste Your CV / Resume Content
                </label>
                <textarea
                  rows={14}
                  value={cvText}
                  onChange={(e) => setCvText(e.target.value)}
                  placeholder="Paste your education, skills, projects, and contact info here..."
                  className="w-full p-4 bg-surface-2 rounded-2xl text-sm text-text-hi border-0 focus:ring-2 focus:ring-primary/20 focus:bg-white outline-none transition-all font-mono leading-relaxed resize-none"
                />
              </div>

              {error && (
                <div className="bg-error-bg text-error px-4 py-3 rounded-xl text-xs font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary text-white py-3.5 rounded-xl font-semibold text-sm hover:bg-primary-light transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing with AI...
                  </>
                ) : (
                  <>
                    <span className="material-symbols-rounded text-lg">auto_awesome</span>
                    Analyze CV with AI
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Feedback Results */}
        <div className="lg:col-span-6 space-y-6">
          {!feedback ? (
            <div className="bg-white rounded-3xl p-10 text-center shadow-card border border-surface-3 h-full flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-primary-pale text-primary flex items-center justify-center mx-auto mb-4">
                <span className="material-symbols-rounded text-3xl">insights</span>
              </div>
              <h3 className="font-display font-bold text-lg text-text-hi mb-1">Your AI Evaluation Will Appear Here</h3>
              <p className="text-sm text-text-lo max-w-sm mx-auto">
                Paste your resume on the left or click "Load Sample CV" and hit Analyze to see your score and recommendations.
              </p>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Score Card */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-surface-3">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-bold uppercase tracking-wider text-text-lo">Resume Quality Score</span>
                  <span className="text-xs font-bold bg-accent-light text-accent px-3 py-1 rounded-full">
                    {feedback.score >= 80 ? 'Competitive Candidate' : 'Solid Foundation'}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="font-display font-extrabold text-4xl text-primary">{feedback.score}</span>
                  <span className="text-text-lo font-semibold text-lg">/ 100</span>
                </div>
                <p className="text-sm text-text-md leading-relaxed">{feedback.summary}</p>
              </div>

              {/* Strengths Card */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-surface-3">
                <h3 className="font-display font-bold text-base text-text-hi flex items-center gap-2 mb-4">
                  <span className="material-symbols-rounded text-success text-xl">check_circle</span>
                  Key Strengths
                </h3>
                <ul className="space-y-2.5">
                  {feedback.strengths.map((s, idx) => (
                    <li key={idx} className="text-sm text-text-md flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-success mt-2 shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Improvements Card */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-surface-3">
                <h3 className="font-display font-bold text-base text-text-hi flex items-center gap-2 mb-4">
                  <span className="material-symbols-rounded text-warning text-xl">warning</span>
                  Areas for Improvement
                </h3>
                <ul className="space-y-2.5">
                  {feedback.improvements.map((imp, idx) => (
                    <li key={idx} className="text-sm text-text-md flex items-start gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-warning mt-2 shrink-0" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Actionable Recommendations & Keywords */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-card border border-surface-3 space-y-4">
                <h3 className="font-display font-bold text-base text-text-hi flex items-center gap-2">
                  <span className="material-symbols-rounded text-accent text-xl">tips_and_updates</span>
                  Next Steps & Recommended Keywords
                </h3>
                <ul className="space-y-2">
                  {feedback.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-xs text-text-md leading-relaxed flex items-start gap-2">
                      <span className="text-primary font-bold">→</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-surface-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-text-lo mb-2">Keywords to Include</p>
                  <div className="flex flex-wrap gap-1.5">
                    {feedback.suggested_keywords.map((kw) => (
                      <span key={kw} className="text-xs font-semibold bg-accent-light text-accent px-2.5 py-1 rounded-lg">
                        + {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
