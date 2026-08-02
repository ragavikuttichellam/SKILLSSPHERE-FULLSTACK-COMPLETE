import { Link } from 'react-router-dom';

const LAST_UPDATED = 'July 31, 2026';

const SECTIONS = [
  {
    title: '1. Who this applies to',
    body: `These Terms govern your use of SkillSphere — our courses, community, job board, resume builder, and AI assistant — whether you're a student, an instructor, or both. By creating an account, you agree to these Terms.`,
  },
  {
    title: '2. Accounts',
    body: `You're responsible for the activity on your account and for keeping your password secure. You must be old enough to legally enter into these Terms in your country to register. One person, one account — sharing logins to bypass course access isn't allowed.`,
  },
  {
    title: '3. Courses, enrollment & access',
    body: `Enrolling in a paid course or subscribing to a plan gives you a personal, non-transferable license to access that content for as long as your enrollment or subscription remains active. Course content is for your own learning — reselling, redistributing, or publicly re-uploading it isn't permitted.`,
  },
  {
    title: '4. Payments, refunds & subscriptions',
    body: `Prices are shown in the currency displayed at checkout and are processed through Razorpay. If something goes wrong with a purchase, our support team can review it for a refund at our discretion; approved refunds are issued to your original payment method and typically reflect within 5–7 business days. Subscriptions renew automatically at the end of each billing period unless cancelled beforehand — cancelling stops future renewals but doesn't refund the current period.`,
  },
  {
    title: '5. Instructor content',
    body: `If you publish a course as an instructor, you confirm you own the rights to what you upload and that it doesn't infringe on anyone else's copyright. You keep ownership of your content; you're granting SkillSphere a license to host and deliver it to enrolled students.`,
  },
  {
    title: '6. Community & conduct',
    body: `The forums, reviews, and job board are meant to be useful and civil. Harassment, spam, plagiarized submissions, and posting others' personal information without consent are all grounds for content removal and, for repeated violations, account suspension.`,
  },
  {
    title: '7. Certificates',
    body: `Certificates of completion reflect that you finished a course's requirements on SkillSphere; they're not an accredited degree or professional license unless a course explicitly says otherwise. Certificates can be verified using the verification ID printed on them.`,
  },
  {
    title: '8. Termination',
    body: `You can delete your own account at any time from Settings. We may suspend or terminate accounts that violate these Terms, engage in fraud, or pose a security risk to the platform or other users.`,
  },
  {
    title: '9. Disclaimers & liability',
    body: `SkillSphere is provided "as is." We work to keep the platform accurate and available, but we don't guarantee uninterrupted access or that any course will lead to a specific job outcome. To the extent permitted by law, our liability for any claim is limited to the amount you paid us in the 12 months before the claim arose.`,
  },
  {
    title: '10. Changes to these Terms',
    body: `We may update these Terms as the product evolves. If a change is material, we'll make a reasonable effort to notify you — continuing to use SkillSphere after an update means you accept the revised Terms.`,
  },
  {
    title: '11. Contact',
    body: `Questions about these Terms? Reach out through the contact options on our homepage.`,
  },
];

export default function Terms() {
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white px-4 py-12">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="text-lg font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          ⬡ SkillSphere
        </Link>

        <h1 className="text-3xl font-extrabold mt-6 mb-2">Terms of Service</h1>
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
          <Link to="/privacy" className="text-primary hover:underline">Privacy Policy</Link>
          <Link to="/" className="text-gray-400 hover:text-white">← Back to home</Link>
        </div>
      </div>
    </div>
  );
}
