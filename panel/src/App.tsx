import { BrowserRouter } from 'react-router';
import { Panel } from './Panel.tsx';

export function App() {
  return (
    <BrowserRouter>
      <Panel />
    </BrowserRouter>
  );
}
