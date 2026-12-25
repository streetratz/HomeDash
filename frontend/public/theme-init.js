// Apply the stored theme before React mounts to avoid a flash of the wrong
// theme. With no explicit light or dark choice the theme follows the OS colour
// scheme. Loaded as a file so the CSP does not need to allow inline scripts.
try {
  var mode = localStorage.getItem('homedash_theme');
  var dark =
    mode === 'light'
      ? false
      : mode === 'dark' ||
        (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches);
  if (dark) {
    document.documentElement.classList.add('dark');
  }
} catch (_) {
  // Storage can be unavailable (private mode); follow the OS colour scheme.
  if (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.classList.add('dark');
  }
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
