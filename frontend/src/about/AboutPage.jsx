import { useEffect } from 'react'
import Navbar from '../Navbar'
import BackToDashboardButton from '../ui/BackToDashboardButton'
import {
  ArrowRightIcon,
  CameraIcon,
  CloudCheckIcon,
  CoverIcon,
  LockIcon,
  PaletteIcon,
  ViewJournalIcon,
} from '../ui/icons'

const FEATURE_ICONS = {
  canvas: PaletteIcon,
  autosave: CloudCheckIcon,
  media: CameraIcon,
  details: CoverIcon,
  viewer: ViewJournalIcon,
  accounts: LockIcon,
}

const CONTENT = {
  hero: {
    kicker: 'Field Notes',
    title: 'About Explora',
    tagline:
      'A digital travel journal for turning photos, videos, stickers, and notes into a scrapbook you can flip through like a book.',
  },
  // TODO: personalise
  story: {
    kicker: 'The Story',
    heading: 'Why I built Explora',
    paragraphs: [
      'After every trip, my favourite moments ended up buried in an endless camera roll — thousands of unsorted photos with none of the small details, ticket stubs, or stories that made the journey memorable.',
      'I built Explora because I wanted a quiet place to put trips together like a real paper scrapbook: laying out polaroids, video clips, stamps, and handwritten notes at my own pace, then opening them back up as a finished book whenever I want to revisit a trip.',
    ],
    signOff: 'Happy wandering',
  },
  features: {
    kicker: 'Inside the Trunk',
    heading: 'What you can do',
    items: [
      {
        id: 'canvas',
        title: 'Free-form canvas editor',
        description:
          'Drag, resize, rotate, and layer photos, videos, stickers, and text freely on every page — with undo/redo and keyboard shortcuts.',
      },
      {
        id: 'autosave',
        title: 'Autosave that survives a refresh',
        description:
          'Every edit is backed up locally right away and synced automatically, so a refresh, closed tab, or expired session won’t lose your work.',
      },
      {
        id: 'media',
        title: 'Photo & video uploads',
        description:
          'Upload images and video clips directly from your browser, with captured-frame or custom poster thumbnails for your videos.',
      },
      {
        id: 'details',
        title: 'Journal details & covers',
        description:
          'Give each trip a title, destination, description, and cover photo that appear on your bookshelf and on the journal’s opening page.',
      },
      {
        id: 'viewer',
        title: 'Flip-through book viewer',
        description:
          'Read finished journals as a two-page book spread with page turns and a full-screen lightbox for photos and videos.',
      },
      {
        id: 'accounts',
        title: 'Private accounts',
        description:
          'Every explorer gets their own private space — you only ever see your own travel journals and uploaded media.',
      },
    ],
  },
  techStack: {
    kicker: 'Under the Hood',
    heading: 'Built with',
    intro: 'A straightforward web stack powering the canvas editor, book viewer, and media uploads.',
    items: [
      { name: 'React', role: 'Interactive editor & UI' },
      { name: 'Vite', role: 'Fast dev server & bundling' },
      { name: 'Tailwind CSS', role: 'Scrapbook styling & layout' },
      { name: 'FastAPI', role: 'REST API & authentication' },
      { name: 'PostgreSQL', role: 'Journals & page storage' },
      { name: 'Supabase', role: 'Direct photo & video storage' },
    ],
  },
  cta: {
    heading: 'Ready to capture your next trip?',
    body: 'Open your bookshelf to pick up an existing scrapbook or start a fresh journal.',
    buttonLabel: 'Start a journal',
  },
}

export default function AboutPage({ onLogout, onNavigate, userName }) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="min-h-screen bg-beige-light font-sans relative overflow-hidden flex flex-col">
      <div className="absolute top-20 right-10 w-72 h-72 rounded-full bg-terracotta/5 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 left-10 w-80 h-80 rounded-full bg-sage/10 blur-3xl pointer-events-none"></div>

      <Navbar
        onLogout={onLogout}
        userName={userName}
        currentView="about"
        onNavigate={onNavigate}
      />

      {/* Lined up with the navbar logo, outside the content column */}
      <div className="w-full max-w-6xl mx-auto px-6 pt-6 z-10">
        <BackToDashboardButton onClick={() => onNavigate?.('home')} />
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-16 z-10 space-y-12">
        {/* Hero */}
        <section className="pb-8 border-b border-dashed border-beige-dark flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
              {CONTENT.hero.kicker}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-maroon-dark tracking-tight mt-1">
              {CONTENT.hero.title}
            </h1>
            <p className="text-stone-600 text-base sm:text-lg leading-relaxed mt-3">
              {CONTENT.hero.tagline}
            </p>
          </div>

          <div className="hidden sm:flex passport-stamp text-[9px] w-20 h-20 p-1 leading-tight shrink-0 border-terracotta/80 text-terracotta rotate-[7deg] bg-parchment/80 shadow-2xs">
            <span className="font-bold">EXPLORA</span>
            <span className="text-[7px] font-sans mt-0.5">JOURNAL</span>
          </div>
        </section>

        {/* Why I built Explora */}
        <section className="relative bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-10">
          <div className="w-28 h-5 washi-tape absolute -top-2.5 left-8 rotate-[-2deg]"></div>

          <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
            {CONTENT.story.kicker}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-maroon-dark mt-1">
            {CONTENT.story.heading}
          </h2>

          <div className="space-y-4 mt-5 text-sm sm:text-base text-stone-700 leading-relaxed max-w-3xl">
            {CONTENT.story.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <p className="font-handwriting text-2xl text-terracotta font-bold mt-6">
            — {CONTENT.story.signOff}
          </p>
        </section>

        {/* What you can do */}
        <section>
          <div className="mb-6">
            <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
              {CONTENT.features.kicker}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-maroon-dark mt-1">
              {CONTENT.features.heading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {CONTENT.features.items.map((feature, index) => {
              const Icon = FEATURE_ICONS[feature.id]
              const isOdd = index % 2 === 1
              return (
                <article
                  key={feature.id}
                  className={`relative bg-parchment rounded-xl shadow-md border border-beige-dark p-6 flex flex-col transition-transform duration-300 hover:-translate-y-0.5 ${
                    isOdd ? 'sm:rotate-[0.6deg]' : 'sm:rotate-[-0.6deg]'
                  } hover:rotate-0`}
                >
                  <div
                    className={`w-16 h-4 washi-tape absolute -top-2 left-1/2 -translate-x-1/2 ${
                      isOdd ? 'rotate-[2deg]' : 'rotate-[-2deg]'
                    }`}
                  ></div>

                  <div className="w-10 h-10 rounded-xl bg-beige-medium border border-beige-dark flex items-center justify-center text-maroon mb-4">
                    {Icon && <Icon size={20} weight="duotone" />}
                  </div>

                  <h3 className="font-serif text-lg font-bold text-maroon-dark">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-stone-600 leading-relaxed mt-2">
                    {feature.description}
                  </p>
                </article>
              )
            })}
          </div>
        </section>

        {/* Built with */}
        <section className="bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border border-beige-dark p-6 sm:p-8">
          <span className="font-mono text-[10px] tracking-widest uppercase text-terracotta font-bold">
            {CONTENT.techStack.kicker}
          </span>
          <h2 className="font-serif text-2xl font-bold text-maroon-dark mt-1">
            {CONTENT.techStack.heading}
          </h2>
          <p className="text-sm text-stone-600 mt-1.5">
            {CONTENT.techStack.intro}
          </p>

          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
            {CONTENT.techStack.items.map((tech) => (
              <li
                key={tech.name}
                className="rounded-xl bg-beige-light/85 border border-beige-dark/80 px-4 py-3"
              >
                <p className="font-mono text-xs font-bold text-maroon-dark uppercase tracking-wider">
                  {tech.name}
                </p>
                <p className="text-xs text-stone-600 mt-0.5">{tech.role}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Call to action */}
        <section className="relative bg-parchment rounded-2xl shadow-xl shadow-maroon/5 border-2 border-dashed border-beige-dark p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-2xl font-bold text-maroon-dark">
              {CONTENT.cta.heading}
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              {CONTENT.cta.body}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.('home')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-maroon hover:bg-maroon-dark text-white font-bold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer border border-maroon-dark shrink-0"
          >
            <span className="font-serif tracking-wide">{CONTENT.cta.buttonLabel}</span>
            <ArrowRightIcon size={16} weight="bold" className="text-gold" />
          </button>
        </section>
      </main>

      <footer className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 border-t border-beige-dark/50 text-xs text-stone-500 flex items-center justify-between gap-4">
        <span>© {new Date().getFullYear()} Explora</span>
        <div className="flex items-center gap-3">
          <a href="#privacy" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
            Privacy
          </a>
          <span aria-hidden="true">·</span>
          <a href="#terms" className="hover:text-maroon underline-offset-2 hover:underline transition-colors">
            Terms
          </a>
        </div>
      </footer>
    </div>
  )
}
