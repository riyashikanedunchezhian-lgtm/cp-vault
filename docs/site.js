(function () {
  const cfg = window.CP_VAULT_CONFIG || { repoOwner: '', repoName: '', version: '1.0.0' };
  const configured = Boolean(cfg.repoOwner && cfg.repoName);
  const tag = `v${cfg.version || '1.0.0'}`;
  const repoUrl = configured ? `https://github.com/${cfg.repoOwner}/${cfg.repoName}` : '';
  const chromeUrl = configured
    ? `${repoUrl}/releases/download/${tag}/cp-vault-chrome-${tag}.zip`
    : '';
  const firefoxUrl = configured
    ? `${repoUrl}/releases/download/${tag}/cp-vault-firefox-${tag}.zip`
    : '';

  const bindLink = (selector, url, fallbackText) => {
    document.querySelectorAll(selector).forEach((el) => {
      if (configured && url) {
        el.setAttribute('href', url);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noreferrer');
        el.removeAttribute('aria-disabled');
      } else {
        el.setAttribute('href', '#download');
        el.setAttribute('aria-disabled', 'true');
        if (fallbackText) el.setAttribute('title', fallbackText);
      }
    });
  };

  bindLink('[data-repo-link]', repoUrl, 'Set repoOwner and repoName in docs/config.js');
  bindLink('[data-download-chrome]', chromeUrl, 'Configure docs/config.js after publishing your GitHub Release');
  bindLink('[data-download-firefox]', firefoxUrl, 'Configure docs/config.js after publishing your GitHub Release');

  const notice = document.getElementById('config-notice');
  if (notice && configured) {
    notice.style.display = 'none';
  }

  // Install tabs
  const btns = document.querySelectorAll('.tab-btn');
  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-tab');
      btns.forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      const panel = document.getElementById(target);
      if (panel) panel.classList.add('active');
    });
  });
})();
