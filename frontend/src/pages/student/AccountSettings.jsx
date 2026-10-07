import { useContext, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { api } from '../../api/client';

export default function AccountSettings() {
  const { user, logout } = useContext(AuthContext);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const changePassword = async (event) => {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      await api.post('/auth/change-password', { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword(''); setNewPassword('');
      logout('/signin');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  const deleteAccount = async (event) => {
    event.preventDefault();
    if (!window.confirm('Permanently delete your account and all saved data?')) return;
    setBusy(true); setError(''); setMessage('');
    try {
      await api.post('/auth/delete-account', { password: deletePassword });
      logout('/');
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <main className="w-full max-w-3xl mx-auto px-6 py-12">
      <div className="mb-8">
        <p className="text-xs font-bold tracking-widest uppercase text-accent mb-2">Your account</p>
        <h1 className="font-display font-extrabold text-3xl text-primary">Account settings</h1>
        <p className="text-text-md mt-2">Manage your sign in details and personal data.</p>
      </div>
      {message && <p role="status" className="mb-5 rounded-xl bg-success-bg text-success px-4 py-3 text-sm">{message}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl bg-error-bg text-error px-4 py-3 text-sm">{error}</p>}
      <div className="space-y-6">
        <section className="bg-white rounded-2xl shadow-card p-6 md:p-8">
          <h2 className="font-display font-bold text-xl text-primary mb-1">Account security</h2>
          <p className="text-sm text-text-md mb-6">Signed in as <strong>{user?.email}</strong></p>
          <form onSubmit={changePassword} className="space-y-4">
            <label className="block text-sm font-semibold text-text-hi">Current password
              <input required type="password" autoComplete="current-password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-surface-3 px-4 py-3 outline-none focus:border-primary" />
            </label>
            <label className="block text-sm font-semibold text-text-hi">New password
              <input required minLength={10} maxLength={72} type="password" autoComplete="new-password" value={newPassword} onChange={e => setNewPassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-surface-3 px-4 py-3 outline-none focus:border-primary" />
              <span className="block text-xs font-normal text-text-lo mt-1">Use at least 10 characters.</span>
            </label>
            <button disabled={busy} className="rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-light disabled:opacity-50">Update password</button>
          </form>
        </section>
        <section className="bg-white rounded-2xl shadow-card p-6 md:p-8 border border-error/20">
          <h2 className="font-display font-bold text-xl text-error mb-2">Delete account</h2>
          <p className="text-sm text-text-md mb-5">Permanently removes your profile, saved listings, and match history. This cannot be undone.</p>
          <form onSubmit={deleteAccount} className="space-y-4">
            <label className="block text-sm font-semibold text-text-hi">Confirm your password
              <input required type="password" autoComplete="current-password" value={deletePassword} onChange={e => setDeletePassword(e.target.value)} className="mt-1.5 w-full rounded-xl border border-surface-3 px-4 py-3 outline-none focus:border-error" />
            </label>
            <button disabled={busy} className="rounded-xl border border-error px-6 py-3 text-sm font-semibold text-error hover:bg-error-bg disabled:opacity-50">Delete my account</button>
          </form>
        </section>
      </div>
    </main>
  );
}
