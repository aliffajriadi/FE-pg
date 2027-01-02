import { Logo } from '@/components/shared/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Callout, Code, Section, SimpleTable, Steps } from './ApiDocs';
import { LOGIN_DOCS } from './content-login';
import { CopyForAi } from './CopyForAi';
import { loginDocsMarkdown } from './markdown';

export default function LoginDocs() {
  return (
    <div className="mx-auto flex w-full max-w-7xl gap-10 px-4 py-8 md:px-8">
      <aside className="sticky top-8 hidden h-[calc(100vh-4rem)] w-56 shrink-0 space-y-6 overflow-y-auto lg:block">
        <Logo />
        <nav className="space-y-1">
          {LOGIN_DOCS.sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="block rounded px-2 py-1 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
              {s.title}
            </a>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 space-y-10">
        <header className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">{LOGIN_DOCS.title}</h1>
              <p className="mt-1 text-muted-foreground">{LOGIN_DOCS.tagline}</p>
            </div>
            <ThemeToggle />
          </div>
          <CopyForAi markdown={loginDocsMarkdown()} href="/docs/login.md" />
        </header>

        {LOGIN_DOCS.sections.map((s) => (
          <Section key={s.id} id={s.id} title={s.title} desc={s.desc}>
            {s.steps && <Steps steps={s.steps} />}
            {s.code?.map((c) => (
              <div key={c.title} className="space-y-1">
                <p className="text-sm font-semibold">{c.title}</p>
                <Code>{c.text}</Code>
              </div>
            ))}
            {s.table && <SimpleTable head={s.table.head} rows={s.table.rows} />}
            {s.warning && <Callout tone="warning">{s.warning}</Callout>}
          </Section>
        ))}
      </main>
    </div>
  );
}
