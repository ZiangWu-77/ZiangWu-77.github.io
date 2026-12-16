try {
  // Forget the retired encrypted credential on this browser. Never read its value.
  localStorage.removeItem('ziang.auth.v1');
  document.documentElement.dataset.theme=localStorage.getItem('notes.theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
} catch {}
