// Runs before the first paint, or a saved theme that differs from the system's would show late.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.dataset.theme = theme;
    // The colours are those of ThemeService, which takes over once the app has started.
    for (const meta of document.querySelectorAll('meta[name=theme-color]')) {
      meta.content = theme === 'dark' ? '#000000' : '#e9eff7';
    }
  }
} catch {
  // No access to the storage; the system setting decides.
}
