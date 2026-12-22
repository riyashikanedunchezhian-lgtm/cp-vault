import { extractLeetCodeMetadata } from './extractor';
import { mountVaultWidget } from '../shared/widget';

function init() {
  mountVaultWidget(() => extractLeetCodeMetadata(document, window.location.href));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  setTimeout(init, 600);
}
