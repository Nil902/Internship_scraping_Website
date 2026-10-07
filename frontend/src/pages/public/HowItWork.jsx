import { Link } from 'react-router-dom';

const steps = [
  {
    step: '01',
    icon: 'person_add',
    title: 'Create Your Profile',
    desc: 'Sign up and add your major, skills, interests, availability, and preferred location.',
  },
  {
    step: '02',
    icon: 'auto_awesome',
    title: 'Compare Your Fit',
    desc: 'See how your skills, interests, major, and location relate to each open listing.',
  },
  {
    step: '03',
    icon: 'send',
    title: 'Apply with Confidence',
    desc: 'Open the original listing to apply, then mark it as applied in your personal tracker.',
  },
];

const features = [
  {
    icon: 'hub',
    title: 'Comprehensive Aggregation',
    desc: 'Search current student focused listings and follow each opportunity to its original source.',
    color: 'bg-primary-pale text-primary',
  },
  {
    icon: 'psychology',
    title: 'Profile Matching',
    desc: 'Listings are ranked by shared skills, interests, major, and preferred location.',
    color: 'bg-accent-light text-accent',
  },
  {
    icon: 'description',
    title: 'CV Feedback',
    desc: 'Paste your CV text for a quick structural review of skills, education, experience, and contact details.',
    color: 'bg-info-bg text-info',
  },
  {
    icon: 'bookmark',
    title: 'Application Tracker',
    desc: 'Save roles and record where you have applied so your search stays organised.',
    color: 'bg-warning-bg text-warning',
  },
];

export default function HowItWork() {
  return (
    <div className="w-full">
      {/* Hero */}
      <section className="bg-white px-6 md:px-10 xl:px-16 py-20 md:py-28 text-center">
        <div className="inline-flex items-center gap-2 bg-accent-light text-accent px-3 py-1.5 rounded-full text-[12px] font-bold uppercase tracking-widest mb-6">
          <span className="material-symbols-rounded text-[14px]">auto_awesome</span>
          How InternKH Works
        </div>
        <h1 className="font-display font-bold text-[36px] md:text-[48px] text-primary max-w-3xl mx-auto leading-tight mb-5">
          Intelligent matching for your career
        </h1>
        <p className="text-text-md text-[17px] max-w-2xl mx-auto leading-relaxed">
          Search internship opportunities and find roles that share your interests and skills.
        </p>
      </section>

      {/* Steps */}
      <section className="bg-surface-2 px-6 md:px-10 xl:px-16 py-20">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {steps.map((s, i) => (
            <div key={s.step} className="relative">
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-7 left-[calc(50%+2rem)] w-[calc(100%-2rem)] h-px bg-surface-3" />
              )}
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white shadow-md mb-4">
                    <span className="material-symbols-rounded text-[24px]">{s.icon}</span>
                  </div>
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                </div>
                <h3 className="font-display font-bold text-[18px] text-text-hi mb-2">{s.title}</h3>
                <p className="text-text-md text-[14px] leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Features grid */}
      <section className="bg-white px-6 md:px-10 xl:px-16 py-20">
        <div className="mb-12">
          <div className="inline-flex items-center gap-2 bg-primary-pale text-primary px-3 py-1.5 rounded-full text-[12px] font-bold uppercase tracking-widest mb-4">
            Platform Features
          </div>
          <h2 className="font-display font-bold text-[32px] md:text-[40px] text-primary mb-3">
            Everything in one place
          </h2>
          <p className="text-text-md text-[16px] max-w-2xl leading-relaxed">
            From discovery to application, InternKH has all the tools you need to succeed.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {features.map((f) => (
            <div key={f.title} className="bg-surface-2 rounded-2xl p-6 hover:bg-surface-3 transition-colors">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${f.color}`}>
                <span className="material-symbols-rounded text-[22px]">{f.icon}</span>
              </div>
              <h3 className="font-display font-bold text-[16px] text-text-hi mb-2">{f.title}</h3>
              <p className="text-text-md text-[14px] leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy */}
      <section className="bg-surface-2 px-6 md:px-10 xl:px-16 py-16">
        <div className="bg-white rounded-2xl shadow-card p-8 md:p-10 flex flex-col md:flex-row gap-8 items-start max-w-5xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-success-bg flex items-center justify-center text-success flex-shrink-0">
            <span className="material-symbols-rounded text-[28px]">shield</span>
          </div>
          <div>
            <h2 className="font-display font-bold text-[22px] text-text-hi mb-3">Privacy & Data Handling</h2>
            <p className="text-text-md text-[15px] leading-relaxed mb-5">
              Your profile and saved listings stay in your account. CV text is reviewed when you submit it and is not stored in your profile.
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                'Password stored as a secure hash',
                'Basic account details visible to admins',
                'Delete your account and data at any time',
                'CV feedback uses the text you submit',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2.5 text-[14px] text-text-md">
                  <span className="material-symbols-rounded text-success text-[16px]">check_circle</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary px-6 md:px-10 xl:px-16 py-20 text-center">
        <h2 className="font-display font-bold text-[32px] md:text-[40px] text-white mb-4">
          Ready to find your internship?
        </h2>
        <p className="text-white/70 text-[16px] mb-10 max-w-lg mx-auto">
          Start exploring opportunities and build a profile that helps you focus your search.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/internships" className="inline-flex items-center gap-2 bg-white text-primary font-bold text-[15px] px-8 py-4 rounded-xl hover:bg-surface-2 transition-all shadow-lg">
            <span className="material-symbols-rounded text-[18px]">search</span>
            Browse Internships
          </Link>
          <Link to="/signup" className="inline-flex items-center gap-2 bg-accent text-white font-bold text-[15px] px-8 py-4 rounded-xl hover:opacity-90 transition-all shadow-lg">
            Create a Profile
            <span className="material-symbols-rounded text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
