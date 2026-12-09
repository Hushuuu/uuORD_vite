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
    const section = document.getElementById(hash.slice(1));
    if (section?.matches('details.tips-section')) {
      section.open = true;
    }

    links.forEach(link => {
      if (link.hash === (hash || '#rounds')) {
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
