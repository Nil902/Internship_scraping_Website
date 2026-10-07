import { Link, useLocation } from 'react-router-dom';

const privacy = [
  ['Information you provide', 'We store your email, a hashed password, profile details, and the internships you save or track. CV text you submit is checked for feedback and is not saved to your profile.'],
  ['How it is used', 'Your profile helps rank internships by shared skills, interests, major, and location. Account details allow you to sign in and manage saved listings.'],
  ['Admin access', 'Platform administrators can see your email, name, account status, and academic field to manage accounts. Your CV text is not saved in the admin portal.'],
  ['External listings', 'Applying opens the original source website. That website has its own privacy practices. InternKH records an application only when you choose to mark it in your tracker.'],
  ['Your choices', 'You can update your profile or delete your account and its stored profile, saved listings, and match history in Account Settings.'],
];
const terms = [
  ['Listings', 'InternKH helps you discover opportunities. Confirm eligibility, deadlines, compensation, and application instructions with the original listing before applying.'],
  ['Your account', 'Keep your password secure and provide accurate information. You may use the student account features for your own internship search.'],
  ['Matches and CV feedback', 'Match scores and CV feedback are automated guidance based on the details available. They are not hiring decisions or guarantees of an interview or placement.'],
  ['Application tracking', 'Saving or marking a role as applied updates your personal tracker. It does not submit an application to an employer.'],
];

export default function LegalPage() {
  const isPrivacy = useLocation().pathname === '/privacy';
  const sections = isPrivacy ? privacy : terms;
  return <main className="w-full max-w-4xl mx-auto px-6 py-14 md:py-20">
    <p className="text-xs font-bold tracking-widest uppercase text-accent mb-3">InternKH</p>
    <h1 className="font-display font-extrabold text-4xl text-primary mb-4">{isPrivacy ? 'Privacy Policy' : 'Terms of Service'}</h1>
    <p className="text-text-md leading-relaxed mb-10 max-w-2xl">{isPrivacy ? 'A clear summary of the data used by this service.' : 'How to use InternKH and what its tools provide.'}</p>
    <div className="space-y-5">{sections.map(([title, body]) => <section key={title} className="bg-white rounded-2xl p-6 md:p-7 shadow-card">
      <h2 className="font-display font-bold text-xl text-text-hi mb-2">{title}</h2>
      <p className="text-text-md leading-relaxed">{body}</p>
    </section>)}</div>
    <Link to="/" className="inline-block mt-9 text-primary font-semibold hover:underline">← Back to home</Link>
  </main>;
}
