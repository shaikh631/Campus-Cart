import { Link } from 'react-router-dom';
import { Scene3D } from './Scene3D';

const currentYear = new Date().getFullYear();

export function AuthShell({ title, subtitle, question, linkText, linkTo, children }) {
  return (
    <div className="grid min-h-screen w-full place-items-center bg-brand-soft p-6 text-ink max-sm:p-0">
      <div className="grid w-full max-w-6xl grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)] rounded-[28px] bg-gradient-to-br from-midnight to-brand p-3 max-lg:grid-cols-1 max-lg:rounded-none max-sm:p-2">
        <div className="flex flex-col gap-8 rounded-2xl bg-white p-8 max-sm:p-5">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-2 font-bold text-ink"><b className="grid size-10 place-items-center rounded-full bg-brand text-white">C</b> Campus Cart</Link>
            <p className="m-0 text-sm text-muted">{question} <Link to={linkTo} className="ml-2 inline-block rounded-lg bg-brand-soft px-4 py-2.5 font-semibold text-brand">{linkText}</Link></p>
          </header>
          <main className="my-auto w-full max-w-md self-center">
            <h1 className="m-0 text-3xl font-semibold text-ink">{title}</h1>
            <p className="mt-2 text-muted">{subtitle}</p>
            {children}
          </main>
          <footer className="text-sm text-muted">© {currentYear} Campus Cart</footer>
        </div>
        <div className="flex min-h-96 min-w-0 items-center justify-center overflow-hidden max-lg:hidden"><Scene3D /></div>
      </div>
    </div>
  );
}