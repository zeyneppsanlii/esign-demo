import { APP_TEXT } from './app.constants.ts';
import type { ShellProps } from './app.types.ts';
import { SealMark } from './art/Icons.tsx';

export function Shell({ account, children }: ShellProps) {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <h1>
            <SealMark />
            {APP_TEXT.title}
          </h1>
          {account}
        </div>
      </header>
      <main className="page">{children}</main>
      <footer className="page notice">{APP_TEXT.notice}</footer>
    </>
  );
}
