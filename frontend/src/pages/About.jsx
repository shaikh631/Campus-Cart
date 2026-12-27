import { HeartHandshake, Leaf, ShieldCheck } from 'lucide-react';
import { Card } from '../components/ui';

const values = [
  { icon: HeartHandshake, number: '01', title: 'Student-first', text: 'Every experience is designed around campus schedules, budgets and communities.' },
  { icon: Leaf, number: '02', title: 'Responsible reuse', text: 'Give useful items a second life while reducing waste and making savings.' },
  { icon: ShieldCheck, number: '03', title: 'Safer conversations', text: 'Chat directly with students and arrange meetups in familiar campus locations.' },
];

export default function About() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
      <section className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[.16em] text-brand">About Campus Cart</span>
        <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">A marketplace that makes campus life simpler.</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">Campus Cart helps students buy and sell quality second-hand items within a trusted college community.</p>
      </section>
      <section className="mt-12 grid gap-4 md:grid-cols-3" aria-label="Our values">
        {values.map(({ icon: Icon, number, title, text }) => <Card className="p-6 sm:p-7" key={number}>
          <span className="flex items-center justify-between text-sm font-bold text-brand"><Icon size={22}/>{number}</span>
          <h2 className="mt-7 text-xl font-semibold">{title}</h2>
          <p className="mt-3 leading-relaxed text-muted">{text}</p>
        </Card>)}
      </section>
    </div>
  );
}
