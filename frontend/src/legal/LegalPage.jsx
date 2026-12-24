import { useEffect } from 'react'
import { BackIcon } from '../ui/icons'

const LAST_UPDATED = '24 December 2026'

const CONTENT = {
  privacy: {
    label: 'Legal',
    title: 'Privacy Policy',
    intro:
      'Explora is a personal travel scrapbook app. This policy explains in plain language what information we collect, how it is stored, and how you can delete it.',
    sections: [
      {
        heading: 'What we collect',
        body: 'When you use Explora, we collect your name, email address, a hashed version of your password, the travel journals and pages you create, and the photos, videos, and associated metadata (such as filenames and thumbnails) that you upload.',
      },
      {
        heading: 'Why we collect it',
        body: 'We use this information strictly to operate the service: to sign you in, save your journals, and store and display your uploaded media.',
      },
      {
        heading: 'Where your data is stored',
        body: 'Your account details and journal data are stored in a PostgreSQL database hosted on Supabase, and your uploaded photos and videos are stored in Supabase Storage.',
      },
      {
        heading: 'Uploaded media links',
        body: 'Uploaded photos and videos are reachable by anyone who has their exact, hard-to-guess URL. Explora does not publish or index your uploads, so treat direct file URLs carefully if you copy or share them.',
      },
      {
        heading: 'Browser storage',
        body: 'We store your login token, display name, and any unsaved journal drafts in your browser\u2019s localStorage so you stay signed in and do not lose work on a refresh or dropped connection. Signing out clears your session and local drafts.',
      },
      {
        heading: 'No ads, selling, or tracking',
        body: 'Explora does not show ads, does not sell your data, and does not use tracking or analytics cookies.',
      },
      {
        heading: 'Deleting your account and data',
        body: 'You can permanently delete your account and all associated journals, pages, and uploaded photos and videos at any time directly in the app from the "Delete account" button on your Profile page.',
      },
      {
        heading: 'Contact',
        body: 'If you have questions about this Privacy Policy or your data, contact us at nicolepham50@gmail.com.',
      },
    ],
  },
  terms: {
    label: 'Legal',
    title: 'Terms of Service',
    intro:
      'By creating an account or using Explora, you agree to these simple terms.',
    sections: [
      {
        heading: 'Your content',
        body: 'You keep full ownership of the journals, text, photos, and videos you create or upload. You grant Explora only the limited permission needed to store, process, and display your content for you to run the service.',
      },
      {
        heading: 'Acceptable use',
        body: 'You may not upload or store illegal, infringing, or abusive content, including material that violates someone else\u2019s copyright or privacy.',
      },
      {
        heading: 'Enforcement',
        body: 'We may remove content or suspend or delete accounts that break these rules.',
      },
      {
        heading: 'Account security',
        body: 'You are responsible for keeping your password safe and for all activity under your account.',
      },
      {
        heading: 'Service provided "as is"',
        body: 'Explora is provided "as is" without warranties of any kind. We may update, change, or discontinue the service at any time.',
      },
      {
        heading: 'Contact',
        body: 'If you have questions about these Terms of Service, contact us at nicolepham50@gmail.com.',
      },
    ],
  },
}

export default function LegalPage({ page = 'privacy', onBack }) {
  const doc = CONTENT[page] || CONTENT.privacy
  const otherPage = page === 'terms' ? 'privacy' : 'terms'
  const otherLabel = page === 'terms' ? 'Privacy Policy' : 'Terms of Service'

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])

  return (
    <div className="min-h-screen bg-beige-light flex flex-col font-sans relative overflow-hidden">
      <div className="absolute top-10 -left-20 w-80 h-80 rounded-full bg-terracotta/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 -right-20 w-96 h-96 rounded-full bg-sage/15 blur-3xl pointer-events-none"></div>

      <header className="sticky top-0 z-50 w-full bg-beige-light/85 backdrop-blur-md border-b border-beige-dark/50 shadow-sm">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-maroon hover:text-maroon-dark bg-parchment hover:bg-beige-medium px-3.5 py-1.5 rounded-full border border-beige-dark/80 shadow-2xs transition-colors cursor-pointer"
          >
            <BackIcon size={15} weight="bold" />
            <span>Back</span>
          </button>

          <span className="font-serif text-xl font-bold tracking-tight text-maroon">Explora</span>

          <a
            href={`#${otherPage}`}
            className="text-xs font-semibold text-stone-600 hover:text-maroon underline underline-offset-2 transition-colors"
          >
            {otherLabel}
          </a>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-6 py-10 z-10">
        <article className="bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-10">
          <header className="pb-6 mb-6 border-b border-dashed border-beige-dark">
            <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
              {doc.label}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-maroon-dark mt-1">
              {doc.title}
            </h1>
            <p className="text-xs font-mono text-stone-500 mt-2">
              Last updated: {LAST_UPDATED}
            </p>
            <p className="text-sm text-stone-600 leading-relaxed mt-4">
              {doc.intro}
            </p>
          </header>

          <div className="space-y-6">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-serif text-lg font-bold text-maroon-dark mb-1.5">
                  {section.heading}
                </h2>
                <p className="text-sm text-stone-700 leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </main>
    </div>
  )
}
