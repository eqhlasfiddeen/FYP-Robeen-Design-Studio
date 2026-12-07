(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem('robeen_theme');
  if (saved === 'dark') {
    root.setAttribute('data-theme', 'dark');
  }

  const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isSignedIn = () => localStorage.getItem('robeen_client_signed_in') === 'true';

  if (!isSignedIn() && (page === 'book.html' || page === 'book-details.html')) {
    window.location.replace('login.html?next=book.html');
    return;
  }

  function renderButton(btn) {
    const isDark = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.innerHTML = isDark
      ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg><span>Light</span>'
      : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg><span>Dark</span>';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const actions = document.querySelector('.nav-actions');
    if (actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'theme-toggle';
      btn.className = 'btn btn-ghost btn-sm';
      renderButton(btn);

      btn.addEventListener('click', () => {
        const nextIsDark = root.getAttribute('data-theme') !== 'dark';
        if (nextIsDark) {
          root.setAttribute('data-theme', 'dark');
          localStorage.setItem('robeen_theme', 'dark');
        } else {
          root.removeAttribute('data-theme');
          localStorage.setItem('robeen_theme', 'light');
        }
        renderButton(btn);
      });

      actions.prepend(btn);

      const badge = document.querySelector('.proto-badge');
      const isClientView = badge && badge.textContent.trim().toLowerCase() === 'client view';
      if (isClientView) {
        const authLink = actions.querySelector('a[href="login.html"]');
        if (authLink) {
          if (isSignedIn()) {
            authLink.textContent = 'Sign Out';
            authLink.className = 'btn btn-ghost btn-sm';
            authLink.addEventListener('click', (e) => {
              e.preventDefault();
              localStorage.removeItem('robeen_client_signed_in');
              window.location.href = 'index.html';
            });
          } else {
            authLink.textContent = 'Sign In';
          }
        }
      }
    }

    const badge = document.querySelector('.proto-badge');
    const isClientView = badge && badge.textContent.trim().toLowerCase() === 'client view';
    if (isClientView) {
      document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link) return;
        const href = link.getAttribute('href');
        if (href && (href === 'book.html' || href.startsWith('book.html?')) && !isSignedIn()) {
          e.preventDefault();
          window.location.href = 'login.html?next=book.html';
        }
      });
    }
  });
})();
