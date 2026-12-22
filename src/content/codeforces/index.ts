import { extractCodeforcesMetadata } from './extractor';
import { mountVaultWidget } from '../shared/widget';

function init() {
  mountVaultWidget(() => extractCodeforcesMetadata(document, window.location.href));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
