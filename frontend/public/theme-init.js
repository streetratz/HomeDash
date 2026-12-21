// Apply the stored theme before React mounts to avoid a flash of the wrong
// theme. Dark is the default unless the user chose light or system; system
// follows the OS colour scheme. Loaded as a file so the CSP does not need to
// allow inline scripts.
try {
  var mode = localStorage.getItem('homedash_theme');
  var dark =
    mode === 'light'
      ? false
      : mode === 'system'
        ? typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
        : true;
  if (dark) {
    document.documentElement.classList.add('dark');
  }
} catch (_) {
  // Storage can be unavailable (private mode); keep the default theme.
}

// Reduce motion when the OS asks for it or this device opted in.
var reduceMotion =
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  reduceMotion = reduceMotion || localStorage.getItem('homedash_reduce_motion') === 'reduce';
} catch (_) {
  // Storage can be unavailable (private mode); the OS setting still applies.
}
if (reduceMotion) {
  document.documentElement.classList.add('reduce-motion');
}
