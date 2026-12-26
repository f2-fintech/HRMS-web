import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy Policy — F2 Fintech HRMS',
  description:
    'Privacy policy for the F2 Fintech HRMS mobile application and web portal operated by F2 Fintech Private Limited.'
}

const SUPPORT_EMAIL = 'hr@f2fintech.com'

export default function PrivacyPolicyPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f5f7fb',
        color: '#15123d',
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        padding: '32px 16px 56px'
      }}
    >
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <article
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: '32px 28px',
            border: '1px solid #e2e8f0',
            lineHeight: 1.65,
            fontSize: 14.5,
            color: '#334155'
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#3b3fe8'
            }}
          >
            F2 Fintech Private Limited
          </p>
          <h1 style={{ margin: '8px 0 6px', fontSize: 28, fontWeight: 800, color: '#15123d' }}>
            Privacy Policy — F2 Fintech HRMS
          </h1>
          <p style={{ margin: '0 0 24px', fontSize: 13, color: '#64748b' }}>
            Effective Date: December 26, 2026
          </p>

          <h2 style={{ fontSize: 18, color: '#15123d', marginTop: 24 }}>1. Overview</h2>
          <p>
            F2 Fintech Private Limited operates the F2 Fintech HRMS mobile app and web portal for
            internal human resource operations, including employee directory, attendance tracking,
            leave management, and expense submissions.
          </p>

          <h2 style={{ fontSize: 18, color: '#15123d', marginTop: 24 }}>2. Information We Collect</h2>
          <ul style={{ paddingLeft: 20 }}>
            <li>
              <strong>Account &amp; Employee Details:</strong> Name, employee ID, work email, phone
              number, designation, and department details provisioned by HR.
            </li>
            <li>
              <strong>Attendance &amp; Location (When in Use):</strong> Location data collected only
              when you punch in or punch out to verify workplace attendance.
            </li>
            <li>
              <strong>Camera &amp; Photo Library:</strong> Images or receipts you choose to capture
              or upload for attendance verification, expense claims, or profile photos.
            </li>
            <li>
              <strong>Device &amp; App Diagnostics:</strong> Platform and app version used for
              security, troubleshooting, and version compatibility.
            </li>
            <li>
              <strong>Biometric Authentication (Face ID):</strong> Processed securely on-device by
              Apple iOS; biometric data is never transmitted to or stored on our servers.
            </li>
          </ul>

          <h2 style={{ fontSize: 18, color: '#15123d', marginTop: 24 }}>3. How We Use Information</h2>
          <p>
            Information is used solely to operate internal HRMS services: authenticating employees,
            recording attendance and leaves, processing expense reimbursements, maintaining
            workforce records, and providing technical support. We do not sell employee data to
            third parties.
          </p>

          <h2 style={{ fontSize: 18, color: '#15123d', marginTop: 24 }}>4. Data Security &amp; Retention</h2>
          <p>
            Data is transmitted over encrypted HTTPS connections and access is restricted to
            authorized employees and HR administrators. Records are retained in accordance with
            company policy and applicable employment laws.
          </p>

          <h2 style={{ fontSize: 18, color: '#15123d', marginTop: 24 }}>5. Contact &amp; Data Requests</h2>
          <p>
            For questions about this policy or to request updates or deactivation of your account,
            contact our HR/Support team at{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} style={{ color: '#3b3fe8', fontWeight: 600 }}>
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </article>

        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 13,
            color: '#64748b',
            marginTop: 18,
            padding: '0 4px'
          }}
        >
          <span>© 2026 F2 Fintech Private Limited</span>
          <nav style={{ display: 'flex', gap: 18 }}>
            <Link href="/support" style={{ color: '#3b3fe8', textDecoration: 'none', fontWeight: 600 }}>
              Support
            </Link>
            <Link href="/login" style={{ color: '#3b3fe8', textDecoration: 'none', fontWeight: 600 }}>
              HRMS Login
            </Link>
          </nav>
        </footer>
      </div>
    </main>
  )
}
