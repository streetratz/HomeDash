// Apply the stored theme before React mounts to avoid a flash of the wrong
// theme. Dark is the default unless the user explicitly chose light. Loaded as
// a file so the CSP does not need to allow inline scripts.
try {
  if (localStorage.getItem('homedash_theme') !== 'light') {
    document.documentElement.classList.add('dark');
  }
} catch (_) {
  // Storage can be unavailable (private mode); keep the default theme.
}
