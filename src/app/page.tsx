import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  GraduationCap,
  KeyRound,
  Plug,
  ScrollText,
  ShieldCheck,
  UserCog,
  Users,
} from 'lucide-react'
import { LogoMark } from '@/components/brand/logo-mark'
import { CowrieBand } from '@/components/landing/cowrie-band'
import { SpiderMotif } from '@/components/landing/spider-motif'
import { config } from '@/lib/env'
import { ROUTES } from '@/lib/routes'

export const metadata: Metadata = {
  title: '48ID | One identity for the K48 community',
  description:
    'Sign in to 48ID, the identity service of the K48 community: one account for students, staff and every K48 application.',
}

const API_REFERENCE_URL = `${config.backend.url}/api/v1/docs`

const AUDIENCES = [
  {
    icon: GraduationCap,
    title: 'Students and alumni',
    body: 'Sign in once with your matricule, keep your profile up to date and use it in every K48 application.',
  },
  {
    icon: UserCog,
    title: 'Administrators',
    body: 'Create accounts, import a cohort from CSV, manage roles and follow every sensitive action in the audit log.',
  },
  {
    icon: Users,
    title: 'Operators',
    body: 'Students who run an application create its API keys and follow its traffic, without seeing anyone’s password.',
  },
  {
    icon: Plug,
    title: 'K48 applications',
    body: '48hub, LP48 and the next ones sign people in through 48ID and check identities with an API key.',
  },
] as const

const STEPS = [
  {
    icon: BadgeCheck,
    title: 'One account',
    body: 'Each student gets one 48ID account, tied to their matricule. Applications never store passwords.',
  },
  {
    icon: ShieldCheck,
    title: 'Signed tokens',
    body: 'Access tokens are signed with RS256. Applications verify them with 48ID’s public keys, without calling it.',
  },
  {
    icon: KeyRound,
    title: 'API keys',
    body: 'Server-to-server checks use API keys that operators create, rotate and revoke from this portal.',
  },
  {
    icon: ScrollText,
    title: 'Audit log',
    body: 'Sign-ins, role changes and key actions are logged, so admins can see who did what and when.',
  },
] as const

export default function Home() {
  return (
    <div className="bg-background text-foreground min-h-screen">
      <header className="border-border bg-background/90 sticky top-0 z-50 border-b border-dashed backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href="/"
            className="focus-visible:ring-ring/50 flex items-center gap-2.5 rounded-sm outline-none focus-visible:ring-[3px]"
          >
            <LogoMark className="h-7 w-7" />
            <span className="text-sm font-semibold">
              48<span className="text-id-ink">ID</span>
            </span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-2 sm:gap-4">
            <a
              href={API_REFERENCE_URL}
              className="text-muted-foreground hover:text-foreground hidden font-mono text-[11px] tracking-[0.16em] uppercase sm:inline"
            >
              API reference
            </a>
            <Link
              href={ROUTES.LOGIN}
              className="border-border hover:bg-muted focus-visible:ring-ring/50 inline-flex h-9 items-center rounded-sm border px-3 font-mono text-[11px] tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="relative overflow-hidden px-4 pt-20 pb-24 sm:px-6 sm:pt-28 sm:pb-32">
          <div
            aria-hidden="true"
            className="id-dot-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]"
          />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1fr_340px]">
            <div>
              <p className="text-id-ink font-mono text-[11px] tracking-[0.2em] uppercase">
                K48 identity · One account for every K48 app
              </p>
              <h1 className="mt-5 max-w-3xl text-[clamp(38px,6.5vw,76px)] leading-[0.98] font-semibold tracking-[-0.04em]">
                One K48 identity,
                <br />
                <span className="text-muted-foreground">
                  verified once, trusted everywhere.
                </span>
              </h1>
              <p className="text-muted-foreground mt-6 max-w-2xl text-base leading-relaxed sm:text-lg">
                48ID is the identity service of the K48 community. Students,
                staff and operators sign in here; 48hub, LP48 and every K48
                application rely on it to know who is who.
              </p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href={ROUTES.LOGIN}
                  className="bg-id-accent text-id-accent-foreground hover:bg-id-accent/90 focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-sm px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
                >
                  Sign in to the portal
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={API_REFERENCE_URL}
                  className="border-border bg-background/80 hover:bg-muted focus-visible:ring-ring/50 inline-flex h-11 items-center gap-2 rounded-sm border border-dashed px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
                >
                  API reference
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
            <SpiderMotif className="mx-auto hidden w-full max-w-[340px] lg:block" />
          </div>
        </section>

        <CowrieBand />

        <Section
          index="01"
          label="Who uses 48ID"
          title="One account, for everyone who builds and studies at K48."
        >
          <ul className="bg-border border-border grid gap-px overflow-hidden border sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCES.map(({ icon: Icon, title, body }) => (
              <li key={title} className="bg-background p-6">
                <Icon className="text-id-ink h-5 w-5" aria-hidden="true" />
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {body}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          index="02"
          label="How it works"
          title="Verified once by K48, checked by every application."
        >
          <ol className="grid gap-6 sm:grid-cols-2">
            {STEPS.map(({ icon: Icon, title, body }, index) => (
              <li
                key={title}
                className="border-border bg-background/90 flex gap-4 rounded-lg border border-dashed p-6"
              >
                <span className="text-muted-foreground font-mono text-xs tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="flex items-center gap-2 font-medium">
                    <Icon className="text-id-ink h-4 w-4" aria-hidden="true" />
                    {title}
                  </h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <section className="px-4 pb-24 sm:px-6">
          <div className="border-id-ink/50 mx-auto flex max-w-6xl flex-col gap-6 rounded-lg border border-dashed p-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-id-ink flex items-center gap-2 font-mono text-[11px] tracking-[0.2em] uppercase">
                <Plug className="h-3.5 w-3.5" aria-hidden="true" />
                Building a K48 application?
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight">
                Sign people in with 48ID.
              </h2>
              <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed">
                The API reference lists the routes an application needs:
                sign-in, token checks, public identities and the signing keys.
                Ask an administrator for an operator account to get an API key.
              </p>
            </div>
            <a
              href={API_REFERENCE_URL}
              className="bg-foreground text-background hover:bg-foreground/90 focus-visible:ring-ring/50 inline-flex h-11 shrink-0 items-center gap-2 rounded-sm px-5 font-mono text-xs tracking-wider uppercase outline-none focus-visible:ring-[3px]"
            >
              Open the API reference
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-border border-t border-dashed">
        <CowrieBand className="mt-6" />
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-muted-foreground font-mono text-[11px] tracking-wider">
            © {new Date().getFullYear()} KFOKAM48 · 48ID
          </p>
          <p className="text-muted-foreground max-w-xl text-xs leading-relaxed">
            The dotted motifs draw cowrie shells, once money across West and
            Central Africa, and the spider, a figure of wisdom in the art of the
            Cameroon Grassfields.
          </p>
        </div>
      </footer>
    </div>
  )
}

function Section({
  index,
  label,
  title,
  children,
}: {
  index: string
  label: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="px-4 py-20 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-6xl">
        <p className="text-muted-foreground font-mono text-[11px] tracking-[0.2em] uppercase">
          <span className="text-id-ink">{index}</span> / {label}
        </p>
        <h2 className="mt-4 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h2>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  )
}
