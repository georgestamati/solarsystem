// Runs before the first paint, or a saved theme that differs from the system's would show late.
try {
  const theme = localStorage.getItem('theme');
  if (theme === 'dark' || theme === 'light') {
    document.documentElement.dataset.theme = theme;
  }
} catch {
  // No access to the storage; the system setting decides.
}
