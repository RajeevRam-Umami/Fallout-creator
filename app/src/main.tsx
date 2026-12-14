import { createRoot } from 'react-dom/client';
import './styles.css';
import { App } from './ui/App';
import { all } from './engine/core';

all(); // normalise the saved character (equips starting kit) before the first paint

createRoot(document.getElementById('root')!).render(<App />);
