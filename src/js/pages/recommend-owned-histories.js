import { ORDI18n } from '../i18n.js';
import appShared from '../shared/app-shared.js';
import {
  bindClearHistoryActions,
  createHistoryDateFormatter,
  loadClearHistoryDetails,
  loadClearHistoryIndex,
  renderHistory,
  trackedHistoryLevels,
  translate as translateClearHistory,
} from '../shared/clear-history.js';

const { TMO_TRANSFER_DATA, escapeHtml, getDisplayName, getLevelLabel } = appShared;
const sampleSize = 5;

function translate(field, values) {
  return ORDI18n.t(`recommend.owned_history.${field}`, values);
}

function indexHistories(histories, characters) {
  const byCharacter = new Map();
  for (const history of histories) {
    const ids = new Set(history.unitCodes.map((code) => TMO_TRANSFER_DATA.get(code)));
    for (const id of ids) {
      if (!trackedHistoryLevels.includes(characters.get(id)?.level)) continue;
      if (!byCharacter.has(id)) byCharacter.set(id, []);
      byCharacter.get(id).push(history);
    }
  }
  return byCharacter;
}

function sampleHistories(histories, previousSample) {
  const pool = [...histories];
  const count = Math.min(sampleSize, pool.length);
  for (let index = 0; index < count; index += 1) {
    const randomIndex = index + Math.floor(Math.random() * (pool.length - index));
    [pool[index], pool[randomIndex]] = [pool[randomIndex], pool[index]];
  }

  const sample = pool.slice(0, count);
  if (pool.length > count && previousSample && sample.every((history) => previousSample.has(history))) {
    const replacement = count + Math.floor(Math.random() * (pool.length - count));
    sample[count - 1] = pool[replacement];
  }
  return sample;
}

export function initOwnedHistorySection(section, characters, openSkills) {
  const list = section.querySelector('[data-owned-history-list]');
  const previousSamples = new WeakMap();
  const dateFormatter = createHistoryDateFormatter();
  let historyIndexPromise;

  function getHistoryIndex() {
    historyIndexPromise ??= loadClearHistoryIndex()
      .then((histories) => indexHistories(histories, characters))
      .catch((error) => {
        historyIndexPromise = undefined;
        throw error;
      });
    return historyIndexPromise;
  }

  async function updateSample(group) {
    const button = group.querySelector('[data-refresh-owned-histories]');
    if (button.getAttribute('aria-disabled') === 'true') return;

    const status = group.querySelector('[role="status"]');
    const results = group.querySelector('.clear-history-list');
    const characterId = group.dataset.historyCharacter;
    button.setAttribute('aria-disabled', 'true');
    status.textContent = translateClearHistory('loading');

    try {
      const index = await getHistoryIndex();
      if (!group.isConnected) return;

      const histories = index.get(characterId) ?? [];
      const sample = sampleHistories(histories, previousSamples.get(group));
      const details = await loadClearHistoryDetails(sample);
      if (!group.isConnected) return;

      results.innerHTML = details.map((history, sampleIndex) => renderHistory(
        history,
        characters,
        dateFormatter,
        `recommend-owned-history-${characterId}-${sampleIndex}`,
        { showDifficulty: true },
      )).join('');
      status.textContent = sample.length
        ? translate('showing', { count: sample.length, total: histories.length })
        : translate('empty');
      previousSamples.set(group, new Set(sample));
    } catch (error) {
      status.textContent = translateClearHistory('load_error');
      console.error('Failed to load owned character clear histories:', error);
    } finally {
      button.removeAttribute('aria-disabled');
    }
  }

  list.addEventListener('toggle', (event) => {
    const group = event.target;
    if (group.matches('details[data-history-character][open]') && !previousSamples.has(group)) {
      updateSample(group);
    }
  }, true);
  list.addEventListener('click', (event) => {
    const button = event.target.closest('[data-refresh-owned-histories]');
    if (button) updateSample(button.closest('[data-history-character]'));
  });
  bindClearHistoryActions(list, characters, openSkills);

  return (ownedRecords) => {
    section.hidden = ownedRecords.length === 0;
    list.innerHTML = ownedRecords.map((record) => `
      <details data-history-character="${escapeHtml(record.character_id)}">
        <summary>
          ${escapeHtml(getDisplayName(record))}
          <span class="recommend-owned-upward-rarity">${escapeHtml(getLevelLabel(record.level))}</span>
        </summary>
        <div class="recommend-owned-history-content">
          <div class="recommend-owned-history-toolbar">
            <button type="button" class="secondary" data-refresh-owned-histories>
              ${escapeHtml(translate('refresh'))}
            </button>
            <p role="status"></p>
          </div>
          <div class="clear-history-list"></div>
        </div>
      </details>
    `).join('');
  };
}
