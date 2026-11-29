import { useEffect, useState } from 'react';
import TestCases from './pages/TestCases.jsx';
import Execution from './pages/Execution.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Monitoring from './pages/Monitoring.jsx';

const PAGES = { 'test-cases': ['Test Cases', TestCases], execution: ['Sprints & Execution', Execution],
  dashboard: ['Dashboard', Dashboard], monitoring: ['Monitoring', Monitoring] };
const current = () => (PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'test-cases');

export default function App() {
  const [page, setPage] = useState(current);
  useEffect(() => {
    const onHash = () => setPage(current());
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);
  const Page = PAGES[page][1];
  return (
    <>
      <header className="flex flex-wrap items-center gap-6 bg-slate-900 px-6 py-3 text-white">
        <span className="text-lg font-bold">TestDeck</span>
        <nav className="flex flex-wrap gap-1">
          {Object.entries(PAGES).map(([key, [label]]) => (
            <a key={key} href={'#' + key} className={`rounded-md px-3 py-1.5 text-sm ${page === key ? 'bg-indigo-600' : 'hover:bg-slate-700'}`}>{label}</a>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6"><Page /></main>
    </>
  );
}
