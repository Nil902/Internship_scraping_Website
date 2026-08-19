import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-68px-200px)] flex items-center justify-center p-6 md:p-12">
      <div className="w-full max-w-2xl bg-surface rounded-2xl shadow-card border border-border-light p-8 md:p-12 text-center">
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-primary-pale text-primary mb-6">
            <span className="material-symbols-rounded text-5xl">
              search_off
            </span>
          </div>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-primary mb-3">
            Oops! Page not found.
          </h1>
          <p className="text-text-md text-base max-w-md mx-auto leading-relaxed">
            The internship listing or page you are looking for might have been removed, had its name changed, or is temporarily unavailable.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/internships"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary text-white font-medium text-sm px-6 py-3 rounded-xl hover:bg-primary-light transition-all shadow-sm"
          >
            <span className="material-symbols-rounded text-lg">work</span>
            Browse Internships
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-primary border border-border-light font-medium text-sm px-6 py-3 rounded-xl hover:border-primary hover:bg-surface-2 transition-all"
          >
            <span className="material-symbols-rounded text-lg">home</span>
            Return Home
          </Link>
        </div>

        <div className="mt-10 pt-6 border-t border-border-light">
          <p className="text-xs text-text-lo">
            Error Code: 404 • InternKH Platform
          </p>
        </div>
      </div>
    </div>
  );
}