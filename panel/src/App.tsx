import { BrowserRouter } from 'react-router';
import { APP_TEXT } from './app.constants.ts';
import { Panel } from './Panel.tsx';

export function App() {
  return (
    <BrowserRouter>
      <header className="masthead">
        <h1>{APP_TEXT.title}</h1>
      </header>
      <main className="page">
        <p>{APP_TEXT.intro}</p>
        <Panel />
      </main>
      <footer className="page notice">{APP_TEXT.notice}</footer>
    </BrowserRouter>
  );
}
