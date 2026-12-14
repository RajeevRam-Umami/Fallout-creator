// The Claude artifact host exposes `window.claude` (used for downloads); it is absent on GitHub Pages.
interface Window {
  claude?: any;
}
