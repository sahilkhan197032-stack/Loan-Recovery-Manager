import { useEffect, useState } from "react";
import { Shield } from "lucide-react";

interface CompanySettings {
  companyName: string;
  email: string | null;
  mobile: string | null;
  address: string | null;
  website: string | null;
  registrationNumber: string | null;
  cinNumber: string | null;
  director1Name: string | null;
  director2Name: string | null;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-gray-900 mb-3 pb-2 border-b border-gray-200">{title}</h2>
      <div className="text-gray-700 space-y-3 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

export default function PrivacyPolicy() {
  const [company, setCompany] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  const effectiveDate = new Date().toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });

  useEffect(() => {
    fetch("/api/company-settings")
      .then((r) => r.json())
      .then((d) => setCompany(d))
      .catch(() => setCompany({ companyName: "Ayij Microfinance Pvt. Ltd.", email: null, mobile: null, address: null, website: null, registrationNumber: null, cinNumber: null, director1Name: null, director2Name: null }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 text-sm">Loading privacy policy…</p>
      </div>
    );
  }

  const name = company?.companyName || "Ayij Microfinance Pvt. Ltd.";
  const email = company?.email || "contact@ayijmicrofinance.com";
  const mobile = company?.mobile || "";
  const address = company?.address || "India";
  const website = company?.website || "";
  const regNo = company?.registrationNumber || "";
  const cin = company?.cinNumber || "";

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-gray-100 p-8 print:shadow-none print:border-none">

        {/* Header */}
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-full bg-green-50 flex items-center justify-center">
            <Shield className="h-5 w-5 text-green-700" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Privacy Policy</h1>
            <p className="text-sm text-gray-500">{name}</p>
          </div>
        </div>

        <div className="flex items-center justify-between mt-4 mb-8">
          <div className="text-xs text-gray-400 space-y-0.5">
            <p>Effective Date: <span className="text-gray-600 font-medium">{effectiveDate}</span></p>
            {regNo && <p>Reg. No.: <span className="text-gray-600">{regNo}</span></p>}
            {cin && <p>CIN: <span className="text-gray-600">{cin}</span></p>}
          </div>
          <button
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 text-xs border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 print:hidden"
          >
            Print / Save PDF
          </button>
        </div>

        <Section title="1. Introduction">
          <p>
            <strong>{name}</strong> ("Company", "we", "us", or "our") is committed to protecting the privacy and
            security of personal information entrusted to us. This Privacy Policy describes how we collect, use,
            store, and protect personal information obtained through our loan EMI recovery management platform,
            including the Recovery Agent mobile application and the Admin web panel.
          </p>
          <p>
            By using our services, you agree to the collection and use of information in accordance with this policy.
            This policy applies to customers, field recovery agents, HR personnel, and administrative users of our system.
          </p>
        </Section>

        <Section title="2. Information We Collect">
          <p>We collect the following categories of personal information:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li><strong>Customer Information:</strong> Full name, mobile number, address, Aadhaar number (masked), PAN number, loan amount, EMI schedule, repayment history, and outstanding balance.</li>
            <li><strong>Agent Information:</strong> Full name, username, mobile number, login credentials (hashed), assigned customer list, and collection activity logs.</li>
            <li><strong>Collection Records:</strong> Payment amounts, collection dates, payment method, and notes recorded by recovery agents.</li>
            <li><strong>Administrative Data:</strong> Login timestamps, IP addresses, session activity, and audit trails for admin and HR users.</li>
            <li><strong>Device Information:</strong> Device model and operating system information from the mobile app for authentication and security purposes.</li>
          </ul>
        </Section>

        <Section title="3. How We Use Your Information">
          <p>The personal information we collect is used exclusively for the following purposes:</p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Managing and tracking loan EMI repayment schedules and collections.</li>
            <li>Enabling field recovery agents to access assigned customer information and record collections.</li>
            <li>Generating loan repayment reports, collection summaries, and No Objection Certificates (NOCs).</li>
            <li>Authenticating users and maintaining secure access to the platform.</li>
            <li>Internal auditing, compliance, and operational reporting.</li>
            <li>Communicating with customers and agents regarding their loan or collection activities.</li>
          </ul>
          <p>
            We do <strong>not</strong> sell, rent, or share personal information with third parties for marketing purposes.
          </p>
        </Section>

        <Section title="4. Data Storage and Security">
          <p>
            All personal data is stored in a secured PostgreSQL database with access controls. We implement the
            following security measures:
          </p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Passwords are stored as salted SHA-256 hashes — never in plain text.</li>
            <li>All data transmissions are encrypted using HTTPS/TLS.</li>
            <li>Access to customer data is restricted based on user roles (Admin, HR, Agent).</li>
            <li>Recovery agents can only view customers assigned to them.</li>
            <li>Session tokens and Bearer tokens are invalidated on logout.</li>
            <li>Regular database backups are performed to prevent data loss.</li>
          </ul>
        </Section>

        <Section title="5. Data Retention">
          <p>
            We retain personal data for as long as necessary to fulfil the purposes described in this policy,
            comply with legal obligations, resolve disputes, and enforce our agreements.
          </p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li>Customer loan and EMI records are retained for a minimum of 7 years after loan closure, as required by applicable financial regulations in India.</li>
            <li>Collection activity logs are retained for 5 years.</li>
            <li>Agent account data is retained for 2 years after account deactivation.</li>
            <li>Audit logs are retained for 3 years.</li>
          </ul>
        </Section>

        <Section title="6. Access and Disclosure">
          <p>
            Access to personal information within our platform is strictly role-based:
          </p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li><strong>Admin:</strong> Full access to all customer, agent, EMI, and collection data.</li>
            <li><strong>HR:</strong> Read-only access to customer and collection records for reporting purposes.</li>
            <li><strong>Recovery Agents:</strong> Access limited to their own assigned customers and collection records.</li>
          </ul>
          <p>
            We may disclose personal information if required to do so by law, court order, or regulatory authority,
            or when we believe in good faith that disclosure is necessary to protect our rights or comply with a
            judicial proceeding or legal process.
          </p>
        </Section>

        <Section title="7. Your Rights">
          <p>
            Customers and individuals whose data we process have the following rights under applicable Indian data
            protection laws:
          </p>
          <ul className="list-disc list-inside space-y-1.5 ml-2">
            <li><strong>Right to Access:</strong> Request a copy of the personal data we hold about you.</li>
            <li><strong>Right to Correction:</strong> Request correction of inaccurate or incomplete personal data.</li>
            <li><strong>Right to Erasure:</strong> Request deletion of your data, subject to legal retention requirements.</li>
            <li><strong>Right to Object:</strong> Object to the processing of your personal data in certain circumstances.</li>
          </ul>
          <p>
            To exercise any of these rights, please contact us using the details in Section 9 below.
          </p>
        </Section>

        <Section title="8. Third-Party Services">
          <p>
            Our platform does not integrate with third-party analytics, advertising, or tracking services.
            No customer data is shared with external parties except as required by law or as explicitly
            consented to by the data subject.
          </p>
        </Section>

        <Section title="9. Children's Privacy">
          <p>
            Our services are not directed to individuals under the age of 18. We do not knowingly collect
            personal information from minors. If we become aware that a minor has provided us with personal data,
            we will take steps to delete such information promptly.
          </p>
        </Section>

        <Section title="10. Changes to This Policy">
          <p>
            We may update this Privacy Policy from time to time to reflect changes in our practices or applicable
            laws. The updated policy will be published with a revised effective date. Continued use of our
            platform after any changes constitutes acceptance of the updated policy.
          </p>
        </Section>

        <Section title="11. Contact Us">
          <p>
            If you have any questions, concerns, or requests regarding this Privacy Policy or the handling of
            your personal data, please contact us:
          </p>
          <div className="mt-3 rounded-lg bg-gray-50 border border-gray-100 p-4 space-y-1.5 text-sm">
            <p className="font-semibold text-gray-900">{name}</p>
            {address && <p>📍 {address}</p>}
            {email && <p>✉️ <a href={`mailto:${email}`} className="text-green-700 underline">{email}</a></p>}
            {mobile && <p>📞 {mobile}</p>}
            {website && <p>🌐 <a href={website} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">{website}</a></p>}
            {regNo && <p>Reg. No.: {regNo}</p>}
            {cin && <p>CIN: {cin}</p>}
          </div>
        </Section>

        <div className="mt-10 pt-6 border-t border-gray-100 text-xs text-gray-400 text-center">
          This privacy policy was auto-generated for {name} · Last updated {effectiveDate}
        </div>
      </div>
    </div>
  );
}
