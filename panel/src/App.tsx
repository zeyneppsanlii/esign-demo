import { APP_TEXT } from './app.constants.ts';

export function App() {
  return (
    <>
      <header className="masthead">
        <h1>{APP_TEXT.title}</h1>
      </header>
      <main className="page">
        <p>{APP_TEXT.intro}</p>
      </main>
      <footer className="page notice">{APP_TEXT.notice}</footer>
    </>
  );
}
