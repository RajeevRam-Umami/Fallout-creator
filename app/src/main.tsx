import { createRoot } from 'react-dom/client';
import { commitChange } from './engine/store';
import './styles.css';
import { App } from './ui/app';

commitChange(); // normalise the saved character (equips starting kit) before the first paint

createRoot(document.getElementById('root')!).render(<App />);
