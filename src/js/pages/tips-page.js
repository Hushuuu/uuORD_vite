import { ORDI18n } from '../i18n.js';

export default function initTipsPage(records) {
  const characters = new Map(records.map(record => [record.character_id, record]));
  document.querySelectorAll('.tips-story-table [data-character-id]').forEach(name => {
    const character = characters.get(name.dataset.characterId);
    if (character) {
      name.textContent = ORDI18n.getDisplayName(character);
    }
  });

  const links = document.querySelectorAll('.tips-nav a');

  function selectSection(hash) {
    const target = document.getElementById(hash.slice(1));
    const section = target?.closest('details.tips-section');
    const selectedHash = section ? `#${section.id}` : hash || '#rounds';
    if (section) {
      section.open = true;
    }

    links.forEach(link => {
      if (link.hash === selectedHash) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  links.forEach(link => {
    link.addEventListener('click', event => {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        selectSection(link.hash);
      }
    });
  });
  window.addEventListener('hashchange', () => selectSection(window.location.hash));
  selectSection(window.location.hash);
}
