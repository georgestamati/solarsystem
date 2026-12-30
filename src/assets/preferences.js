// Runs before the first paint, or the saved preferences would take effect late.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.dataset.theme = theme;
    // The colours are those of ThemeService, which takes over once the app has started.
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) {
      meta.content = theme === 'dark' ? '#000000' : '#e9eff7';
    }
  }
  if (localStorage.getItem('motion') === 'paused') {
    document.documentElement.toggleAttribute('data-motion-paused', true);
  }
} catch {
  // No access to the storage; the system setting decides.
}
