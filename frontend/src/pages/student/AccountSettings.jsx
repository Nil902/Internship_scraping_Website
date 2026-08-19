export default function AccountSettings() {
  return (
    <div className="w-full max-w-2xl mx-auto px-gutter py-stack-lg">
      <div className="mb-stack-lg">
        <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-primary mb-2">Account Settings</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">Manage your account preferences and security settings.</p>
      </div>

      <div className="space-y-6">
        {/* Email / Password */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-border-light shadow-[0_4px_15px_rgba(26,54,93,0.05)]">
          <h2 className="font-headline-md text-headline-md text-primary mb-5">Account Security</h2>
          <div className="space-y-4">
            <div>
              <label className="block font-label-md text-label-md text-heading-near-black mb-1.5" htmlFor="email">Email Address</label>
              <input className="w-full px-4 py-2.5 border border-border-light rounded-lg bg-surface focus:outline-none focus:border-primary font-body-md text-body-md" id="email" type="email" defaultValue="sok.dara@student.edu.kh" />
            </div>
            <div>
              <label className="block font-label-md text-label-md text-heading-near-black mb-1.5" htmlFor="newPassword">New Password</label>
              <input className="w-full px-4 py-2.5 border border-border-light rounded-lg bg-surface focus:outline-none focus:border-primary font-body-md text-body-md" id="newPassword" type="password" placeholder="••••••••" />
            </div>
            <button className="bg-primary text-on-primary font-label-md text-label-md px-6 py-2.5 rounded-xl hover:bg-primary-container transition-colors">
              Update Security
            </button>
          </div>
        </div>

        {/* Notifications */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-border-light shadow-[0_4px_15px_rgba(26,54,93,0.05)]">
          <h2 className="font-headline-md text-headline-md text-primary mb-5">Notification Preferences</h2>
          <div className="space-y-4">
            {[
              { id: 'notif-match', label: 'New AI Match Recommendations', desc: 'Get notified when new internships match your profile' },
              { id: 'notif-app', label: 'Application Status Updates', desc: 'Receive updates when your application status changes' },
              { id: 'notif-news', label: 'InternKH Newsletter', desc: 'Weekly career tips and platform updates' },
            ].map((n) => (
              <div key={n.id} className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-label-md text-label-md text-on-surface">{n.label}</p>
                  <p className="font-body-md text-body-md text-on-surface-variant text-sm">{n.desc}</p>
                </div>
                <input id={n.id} type="checkbox" defaultChecked className="w-5 h-5 rounded text-primary border-border-light focus:ring-primary mt-0.5 shrink-0 cursor-pointer" />
              </div>
            ))}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="bg-surface-container-lowest rounded-xl p-6 border border-error-container shadow-[0_4px_15px_rgba(26,54,93,0.05)]">
          <h2 className="font-headline-md text-headline-md text-error mb-3">Danger Zone</h2>
          <p className="font-body-md text-body-md text-on-surface-variant mb-4">
            Permanently delete your account and all associated data. This action cannot be undone.
          </p>
          <button className="border border-error text-error font-label-md text-label-md px-6 py-2.5 rounded-xl hover:bg-error-container transition-colors">
            Delete My Account
          </button>
        </div>
      </div>
    </div>
  );
}