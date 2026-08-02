import { Link } from 'react-router-dom';

const LAST_UPDATED = 'July 31, 2026';

const SECTIONS = [
  {
    title: '1. What we collect',
    body: `Account details you give us directly (name, email, password, optional profile info like bio, headline, and avatar), course activity (enrollments, progress, quiz results, certificates), payment records (amount, plan/course, timestamps — full card details are handled by Razorpay, not stored by us), and basic technical data (IP address, browser/device info, login timestamps) for security purposes.`,
  },
  {
    title: '2. How we use it',
    body: `To run the platform: authenticate you, deliver course content, track your progress, issue certificates, process payments, send transactional emails (verification, receipts, password resets), power live notifications, and provide instructor analytics. We don't sell your personal data.`,
  },
  {
    title: '3. Who sees it',
    body: `Instructors can see enrollment and progress data for their own courses. Other students see only what you choose to make public — your name and avatar on reviews or forum posts, for example. Payment processing is handled by Razorpay under their own privacy terms. We don't share your data with advertisers.`,
  },
  {
    title: '4. Cookies & sessions',
    body: `We use httpOnly cookies to keep you signed in (an access token and a refresh token). These are functional, not tracking/advertising cookies — they exist so you don't have to log in on every request.`,
  },
  {
    title: '5. Data retention',
    body: `We keep your account data for as long as your account is active. Financial records (payments, invoices) are retained even after account deletion where required for accounting and legal compliance, but are no longer tied to an identifiable profile once you delete your account — see "Deleting your account" below.`,
  },
  {
    title: '6. Deleting your account',
    body: `From Settings, you can permanently delete your account. When you do: your name, email, avatar, bio, and other profile fields are removed and replaced with an anonymized placeholder; your resume, notifications, and login sessions are deleted outright; any active subscription is cancelled. Your enrollment history, certificates, and payment records are kept — not tied to your identity anymore — so that certificate verification keeps working for anyone who received a certificate from you, and so we can meet financial record-keeping obligations. This action can't be undone.`,
  },
  {
    title: '7. Your rights',
    body: `You can view and edit most of your profile data directly in Settings at any time. You can request a copy of your data or ask us questions about what we hold by reaching out through the contact options on our homepage, in addition to using the self-service deletion described above.`,
  },
  {
    title: '8. Security',
    body: `Passwords are hashed, not stored in plain text. Sessions use httpOnly, secure cookies. We use role-based access control so only the right people (you, relevant instructors, admins) can see the right data.`,
  },
  {
    title: '9. Children\u2019s privacy',
    body: `SkillSphere isn't directed at children under 13, and we don't knowingly collect data from them.`,
  },
  {
    title: '10. Changes to this policy',
    body: `We may update this policy as the product evolves. Material changes will be communicated on a reasonable-effort basis — continued use after an update means you accept the revised policy.`,
  },
  {
    title: '11. Contact',
    body: `Questions about this policy or your data? Reach out through the contact options on our homepage.`,
  },
];

export default function Privacy() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          ⬡ SkillSphere
        </Link>

        <h1 className="text-3xl font-extrabold mt-6 mb-2">Privacy Policy</h1>
        <p className="text-sm text-gray-500 mb-10">Last updated: {LAST_UPDATED}</p>

        <div className="space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.title}>
              <h2 className="text-lg font-semibold mb-2">{s.title}</h2>
              <p className="text-sm text-gray-400 leading-relaxed">{s.body}</p>
            </section>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-[#2E2E44] flex flex-wrap gap-4 text-sm">
          <Link to="/terms" className="text-primary hover:underline">Terms of Service</Link>
          <Link to="/" className="text-gray-400 hover:text-white">← Back to home</Link>
        </div>
      </div>
    </div>
  );
}
