import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Support — F2 Fintech HRMS',
  description:
    'Official support page for the F2 Fintech HRMS mobile app and web portal. Get help with sign-in, attendance, leaves, and employee account access.'
}

const SUPPORT_EMAIL = 'hr@f2fintech.com'

const faqs = [
  {
    q: 'How do I get an account for F2 Fintech HRMS?',
    a: 'Accounts are provisioned by the F2 Fintech HR/Admin team for authorized employees, contractors, and staff. Please contact HR if you need access or an account activation link.'
  },
  {
    q: 'I forgot my password or cannot sign in.',
    a: 'Use the "Forgot password?" option on the login screen in the mobile app or web portal to receive a password reset link at your registered email address.'
  },
  {
    q: 'Punch-in / location verification is not working.',
    a: 'Ensure location permissions ("While Using the App") are enabled for F2 Fintech HRMS in your device Settings and that you have an active internet connection. If the issue persists, email HR with your employee ID and a screenshot.'
  },
  {
    q: 'How do I attach expense receipts or update my profile photo?',
    a: 'Allow Camera and Photo Library access in your device Settings when prompted by the app. You can also manage your profile from the Profile tab or web portal.'
  },
  {
    q: 'How do I request account deactivation or data removal?',
    a: `Send a request from your registered email address to ${SUPPORT_EMAIL} with your full name and employee ID. Our HR/Admin team will assist in accordance with company policy and applicable law.`
  }
]

export default function SupportPage() {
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
        {/* Header Card */}
        <header
          style={{
            background: 'linear-gradient(135deg, #15123d 0%, #2a2ea8 100%)',
            color: '#ffffff',
            borderRadius: 20,
            padding: '36px 28px',
            boxShadow: '0 12px 32px rgba(21, 18, 61, 0.16)',
            marginBottom: 24
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: '#c7d2fe'
            }}
          >
            F2 Fintech Private Limited
          </p>
          <h1
            style={{
              margin: '10px 0 8px',
              fontSize: 30,
              lineHeight: 1.2,
              fontWeight: 800
            }}
          >
            F2 Fintech HRMS Support
          </h1>
          <p
            style={{
              margin: 0,
              fontSize: 15,
              lineHeight: 1.6,
              color: '#e0e7ff',
              maxWidth: 640
            }}
          >
            Need help with the F2 Fintech HRMS iOS app or web portal? Find contact details
            and answers to common questions below.
          </p>
        </header>

        {/* Contact Card */}
        <section
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 24,
            border: '1px solid #e2e8f0',
            marginBottom: 24
          }}
        >
          <h2 style={{ margin: '0 0 14px', fontSize: 20, fontWeight: 700 }}>
            Contact Support
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16
            }}
          >
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 16
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                SUPPORT EMAIL
              </div>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=F2%20Fintech%20HRMS%20Support`}
                style={{
                  color: '#3b3fe8',
                  fontSize: 15,
                  fontWeight: 700,
                  textDecoration: 'none'
                }}
              >
                {SUPPORT_EMAIL}
              </a>
            </div>

            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 16
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                SUPPORT HOURS
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#15123d' }}>
                Monday – Saturday, 10:00 AM – 6:30 PM IST
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: 16
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 700, color: '#64748b', marginBottom: 6 }}>
                RESPONSE TIME
              </div>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#15123d' }}>
                Usually within 1 business day
              </div>
            </div>
          </div>
          <p style={{ margin: '14px 0 0', fontSize: 13.5, color: '#475569', lineHeight: 1.5 }}>
            When emailing support, please include your <strong>full name</strong>,{' '}
            <strong>employee ID</strong>, <strong>device model / iOS version</strong>, and a brief
            description of the issue.
          </p>
        </section>

        {/* FAQs */}
        <section
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 16,
            padding: 24,
            border: '1px solid #e2e8f0',
            marginBottom: 24
          }}
        >
          <h2 style={{ margin: '0 0 16px', fontSize: 20, fontWeight: 700 }}>
            Frequently Asked Questions
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {faqs.map((item, idx) => (
              <div
                key={idx}
                style={{
                  borderBottom: idx < faqs.length - 1 ? '1px solid #f1f5f9' : 'none',
                  paddingBottom: idx < faqs.length - 1 ? 16 : 0
                }}
              >
                <h3 style={{ margin: '0 0 6px', fontSize: 15.5, fontWeight: 700, color: '#15123d' }}>
                  {item.q}
                </h3>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: '#475569' }}>
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer Links */}
        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: 13,
            color: '#64748b',
            padding: '0 4px'
          }}
        >
          <span>© 2026 F2 Fintech Private Limited. All rights reserved.</span>
          <nav style={{ display: 'flex', gap: 18 }}>
            <Link href="/privacy" style={{ color: '#3b3fe8', textDecoration: 'none', fontWeight: 600 }}>
              Privacy Policy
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
