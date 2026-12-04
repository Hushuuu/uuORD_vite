import { ORDI18n } from '../i18n.js';
import appShared from './app-shared.js';
import { SKILL_ICON } from './skill-description.js';
import historyIndexUrl from 'virtual:clear-history-index';

const { TMO_TRANSFER_DATA, escapeHtml, getDisplayName, getLevelLabel } = appShared;
export const trackedHistoryLevels = [10, 11, 12, 9, 18];
export const routes = new Map([
  ['연합세력', 'routes.alliance'],
  ['패왕의길', 'routes.conqueror'],
  ['도박광', 'routes.gambler'],
  ['최고의도움', 'routes.support'],
]);
export const nodes = new Map([
  ['일석이조', 'alliance.double_reward'],
  ['긴급소집', 'alliance.emergency'],
  ['특성공학', 'alliance.trait_engineering'],
  ['바운티헌터', 'conqueror.bounty_hunter'],
  ['로얄로더', 'conqueror.royal_road'],
  ['계엄령', 'conqueror.martial_law'],
  ['카지노', 'gambler.casino'],
  ['리스크헷지', 'gambler.risk_hedge'],
  ['환전소', 'gambler.exchange'],
  ['역발상', 'support.reverse_thinking'],
  ['최대출력', 'support.max_output'],
  ['연금술', 'support.alchemy'],
]);
const gamblingMetrics = {
  high: ['attempts', 'rare', 'special'],
  mid: ['attempts', 'successes'],
  low: ['attempts', 'common', 'uncommon'],
  lumber: ['attempts', 'successes'],
  other_world: ['attempts', 'successes'],
};
const batchRequests = new Map();
let indexRequest;

export function translate(field, values) {
  return ORDI18n.t(`page.clear_histories.${field}`, values);
}

async function fetchHistoryData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export function loadClearHistoryIndex() {
  indexRequest ??= fetchHistoryData(historyIndexUrl)
    .then(({ batchFiles, rows }) => {
      const indexUrl = new URL(historyIndexUrl, document.baseURI);
      const batchUrls = batchFiles.map((file) => new URL(file, indexUrl).href);
      return rows.map(([batch, offset, difficulty, elder, navigation, node, unitCodes]) => ({
        batchUrl: batchUrls[batch],
        offset,
        difficulty,
        elder,
        navigation,
        node,
        unitCodes,
      }));
    })
    .catch((error) => {
      indexRequest = undefined;
      throw error;
    });
  return indexRequest;
}

function loadHistoryBatch(url) {
  if (!batchRequests.has(url)) {
    const request = fetchHistoryData(url)
      .then((histories) => {
        if (!Array.isArray(histories)) throw new Error('Expected an array of clear histories.');
        return histories;
      })
      .catch((error) => {
        batchRequests.delete(url);
        throw error;
      });
    batchRequests.set(url, request);
  }
  return batchRequests.get(url);
}

export function loadClearHistoryDetails(entries) {
  return Promise.all(entries.map(async ({ batchUrl, offset }) => {
    const histories = await loadHistoryBatch(batchUrl);
    const history = histories[offset];
    if (!history) throw new Error('Clear history is missing from its batch.');
    return history;
  }));
}

export function createHistoryDateFormatter(locale = ORDI18n.getLang() === 'zh' ? 'zh-TW' : 'en') {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Taipei',
  });
}

function getLabel(key, fallback) {
  if (!fallback) return '—';
  if (!key) return fallback;
  const label = ORDI18n.t(key);
  return label === key ? fallback : label;
}

export function getHistoryLabel(field, value) {
  const key = typeof value === 'string' && /^[가-힣]+$/.test(value)
    ? `page.clear_histories.${field}.${value}`
    : null;
  return getLabel(key, value);
}

export function getNavigationLabel(labels, value) {
  const key = labels.get(value);
  return getLabel(key && `page.navigation.${key}`, value);
}

function renderUnit(unit, characters) {
  const character = characters.get(TMO_TRANSFER_DATA.get(unit.code));
  const name = (character && getDisplayName(character)) || unit.name || unit.code;
  const count = unit.count > 1 ? `<span class="clear-unit-count">×${escapeHtml(unit.count)}</span>` : '';
  const badge = character ? `
    <span class="badge badge-${escapeHtml(character.level)}">${escapeHtml(getLevelLabel(character.level))}</span>
  ` : '';
  const skillLabel = translate('skills_for', { name });

  return `
    <span class="clear-unit">
      ${badge}
      <span class="char-card-name clear-unit-name" title="${escapeHtml(name)}">${escapeHtml(name)}</span>
      ${count}
      <button type="button" class="clear-skill-button" data-view-skills="${escapeHtml(character?.character_id)}"
        data-unit-name="${escapeHtml(name)}" title="${escapeHtml(skillLabel)}"
        aria-label="${escapeHtml(skillLabel)}" aria-haspopup="dialog">
        ${SKILL_ICON}
      </button>
    </span>
  `;
}

function renderGambling(gambling) {
  const groups = Object.entries(gamblingMetrics).map(([group, metrics]) => {
    const stats = metrics.map((metric) => `
      <div>
        <dt>${escapeHtml(translate(`gambling.${metric}`))}</dt>
        <dd>${escapeHtml(gambling?.[group]?.[metric] ?? '—')}</dd>
      </div>
    `).join('');

    return `
      <div class="clear-gambling-group">
        <h4>${escapeHtml(translate(`gambling.${group}`))}</h4>
        <dl>${stats}</dl>
      </div>
    `;
  }).join('');

  return `
    <section class="clear-gambling">
      <h3>${escapeHtml(translate('gambling.heading'))}</h3>
      <div class="clear-gambling-list">${groups}</div>
    </section>
  `;
}

export function renderHistory(history, characters, dateFormatter, metadataId, { showDifficulty = false } = {}) {
  const difficulty = showDifficulty ? escapeHtml(getHistoryLabel('difficulties', history.difficulty)) : '';
  const detailsId = escapeHtml(metadataId);
  const units = history.units.length
    ? history.units.map((unit) => renderUnit(unit, characters)).join('')
    : `<span class="clear-muted">${escapeHtml(translate('no_units'))}</span>`;
  const fields = [
    ['elder', getHistoryLabel('elders', history.elder)],
    ['final_unit_count', history.finalUnitCount ?? '—'],
    ['navigation', getNavigationLabel(routes, history.navigation)],
    ['node', getNavigationLabel(nodes, history.node)],
  ];
  const metadata = fields.map(([key, value]) => `
    <div>
      <dt>${escapeHtml(translate(key))}</dt>
      <dd>${escapeHtml(value)}</dd>
    </div>
  `).join('');

  return `
    <article class="clear-history">
      <button type="button" class="clear-history-heading" aria-expanded="false" aria-controls="${detailsId}">
        ${difficulty ? `<span class="clear-history-difficulty">${difficulty}</span>` : ''}
        <time datetime="${escapeHtml(history.createdAt)}" title="UTC+08:00">
          ${escapeHtml(dateFormatter.format(new Date(history.createdAt)))}
        </time>
        <span class="clear-history-action">${escapeHtml(translate('details'))}</span>
      </button>
      <div class="clear-units">${units}</div>
      <div id="${detailsId}" class="clear-history-details" hidden>
        <dl class="clear-history-metadata">${metadata}</dl>
        ${renderGambling(history.gambling)}
      </div>
    </article>
  `;
}

export function bindClearHistoryActions(container, characters, openSkills) {
  container.addEventListener('click', (event) => {
    const skill = event.target.closest('[data-view-skills]');
    if (skill) {
      const record = characters.get(skill.dataset.viewSkills);
      openSkills(record, skill.dataset.unitName, ORDI18n.getLang() === 'en');
      return;
    }

    const heading = event.target.closest('.clear-history-heading');
    if (heading) {
      const metadata = document.getElementById(heading.getAttribute('aria-controls'));
      heading.setAttribute('aria-expanded', String(metadata.hidden));
      metadata.hidden = !metadata.hidden;
    }
  });
}
