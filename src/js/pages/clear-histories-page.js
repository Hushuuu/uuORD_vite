import { ORDI18n } from '../i18n.js';
import appShared from '../shared/app-shared.js';
import { createSkillDialog } from '../shared/skill-description.js';
import {
  bindClearHistoryActions,
  createHistoryDateFormatter,
  getHistoryLabel,
  getNavigationLabel,
  loadClearHistoryDetails,
  loadClearHistoryIndex,
  nodes,
  renderHistory,
  routes,
  trackedHistoryLevels,
  translate,
} from '../shared/clear-history.js';

const { TMO_TRANSFER_DATA, escapeHtml, getDisplayName, getLevelLabel } = appShared;
const pageSize = 20;

function renderDifficultyPanel(panel, runs, characters, dateFormatter) {
  if (!runs.length) {
    panel.innerHTML = `<p class="clear-muted">${escapeHtml(translate('filters.no_matches'))}</p>`;
    return;
  }

  panel.innerHTML = `
    <div class="clear-history-list"></div>
    <p class="clear-muted" role="status" hidden></p>
    <button type="button" class="clear-load-more">${escapeHtml(translate('more'))}</button>
  `;
  const list = panel.querySelector('.clear-history-list');
  const status = panel.querySelector('[role="status"]');
  const button = panel.querySelector('.clear-load-more');
  let nextIndex = 0;

  async function appendRuns(focusNewHistory = false) {
    if (button.getAttribute('aria-disabled') === 'true') return;

    button.setAttribute('aria-disabled', 'true');
    status.textContent = translate('loading');
    status.hidden = false;

    try {
      const batch = await loadClearHistoryDetails(runs.slice(nextIndex, nextIndex + pageSize));
      if (list.parentElement !== panel) return;

      const previousRun = list.lastElementChild;
      const markup = batch.map((history, index) => (
        renderHistory(history, characters, dateFormatter, `${panel.id}-run-${nextIndex + index}`)
      ));
      list.insertAdjacentHTML('beforeend', markup.join(''));
      nextIndex += batch.length;
      status.hidden = true;
      button.textContent = translate('more');
      button.hidden = nextIndex >= runs.length;
      if (focusNewHistory && !panel.hidden) {
        const firstAdded = previousRun ? previousRun.nextElementSibling : list.firstElementChild;
        firstAdded?.querySelector('.clear-history-heading').focus();
      }
    } catch (error) {
      status.textContent = translate('batch_load_error');
      button.textContent = translate('retry');
      console.error('Failed to load clear history details:', error);
    } finally {
      button.removeAttribute('aria-disabled');
    }
  }

  button.addEventListener('click', () => appendRuns(true));
  appendRuns();
}

function renderFilterOptions(histories, field, getOptionLabel) {
  const values = new Set(histories.map((history) => history[field]).filter(Boolean));
  const options = [...values].map((value) => (
    `<option value="${escapeHtml(value)}">${escapeHtml(getOptionLabel(value))}</option>`
  ));
  return `<option value="">${escapeHtml(translate('filters.all'))}</option>${options.join('')}`;
}

function renderFilterSelect(histories, field, getOptionLabel) {
  return `
    <label class="clear-filter-field">
      <span>${escapeHtml(translate(field))}</span>
      <select name="${field}">
        ${renderFilterOptions(histories, field, getOptionLabel)}
      </select>
    </label>
  `;
}

function renderCharacterStats(container, runs, runCharacters, characters, selectedCharacters, locale) {
  const counts = new Map();
  for (const history of runs) {
    for (const id of runCharacters.get(history)) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  for (const id of selectedCharacters) {
    if (!counts.has(id)) counts.set(id, 0);
  }

  const entries = [...counts].map(([id, count]) => {
    const character = characters.get(id);
    return { id, count, level: character.level, name: getDisplayName(character) };
  }).sort((left, right) => right.count - left.count || left.name.localeCompare(right.name, locale));

  container.innerHTML = trackedHistoryLevels.map((level) => {
    const buttons = entries.filter((entry) => entry.level === level).map(({ id, name, count }) => `
      <button type="button" class="clear-stat-button" data-character-id="${escapeHtml(id)}"
        aria-pressed="${selectedCharacters.has(id)}"
        aria-label="${escapeHtml(translate('filters.character_count', { name, count }))}">
        ${escapeHtml(name)} <span class="clear-stat-count">${count}</span>
      </button>
    `).join('');
    if (!buttons) return '';

    return `
      <section class="clear-stat-group">
        <h3 class="badge badge-${level}">${escapeHtml(getLevelLabel(level))}</h3>
        <div class="clear-stat-buttons">${buttons}</div>
      </section>
    `;
  }).join('') || `<p class="clear-muted">${escapeHtml(translate('filters.no_characters'))}</p>`;
}

function renderGroups(container, histories, characters) {
  const locale = ORDI18n.getLang() === 'zh' ? 'zh-TW' : 'en';
  const dateFormatter = createHistoryDateFormatter(locale);
  const groups = new Map();
  for (const history of histories) {
    if (!groups.has(history.difficulty)) groups.set(history.difficulty, []);
    groups.get(history.difficulty).push(history);
  }

  const runCharacters = new Map(histories.map((history) => {
    const ids = new Set();
    for (const code of history.unitCodes) {
      const id = TMO_TRANSFER_DATA.get(code);
      if (trackedHistoryLevels.includes(characters.get(id)?.level)) ids.add(id);
    }
    return [history, ids];
  }));
  const selectedCharacters = new Set();
  const getNodeLabel = (value) => getNavigationLabel(nodes, value);

  const tablist = document.createElement('div');
  tablist.className = 'clear-difficulty-tabs';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', translate('difficulty'));
  container.append(tablist);

  const filters = document.createElement('div');
  filters.className = 'clear-filters';
  filters.innerHTML = `
    <div class="clear-filter-controls">
      ${renderFilterSelect(histories, 'elder', (value) => getHistoryLabel('elders', value))}
      ${renderFilterSelect(histories, 'navigation', (value) => getNavigationLabel(routes, value))}
      ${renderFilterSelect(histories, 'node', getNodeLabel)}
      <button type="button" class="clear-reset-filters">${escapeHtml(translate('filters.reset'))}</button>
    </div>
    <details class="clear-character-stats" open>
      <summary>${escapeHtml(translate('filters.character_stats'))}</summary>
      <p class="clear-muted">${escapeHtml(translate('filters.character_help'))}</p>
      <div class="clear-stat-groups"></div>
    </details>
    <p class="clear-result-count" role="status"></p>
  `;
  container.append(filters);
  const elderFilter = filters.querySelector('[name="elder"]');
  const navigationFilter = filters.querySelector('[name="navigation"]');
  const nodeFilter = filters.querySelector('[name="node"]');
  const reset = filters.querySelector('.clear-reset-filters');
  const stats = filters.querySelector('.clear-stat-groups');
  const resultCount = filters.querySelector('.clear-result-count');

  const tabs = [...groups].map(([difficulty, runs], index) => {
    const label = getHistoryLabel('difficulties', difficulty);
    const tab = document.createElement('button');
    const panel = document.createElement('section');
    tab.type = 'button';
    tab.id = `clear-difficulty-tab-${index}`;
    tab.textContent = label;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `clear-difficulty-panel-${index}`);
    panel.id = `clear-difficulty-panel-${index}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tablist.append(tab);
    container.append(panel);
    return { tab, panel, runs };
  });

  let activeIndex = 0;
  let metadataMatches = [];

  function updateResults() {
    const { panel } = tabs[activeIndex];
    const matches = metadataMatches.filter((history) => {
      const ids = runCharacters.get(history);
      for (const id of selectedCharacters) {
        if (!ids.has(id)) return false;
      }
      return true;
    });
    renderDifficultyPanel(panel, matches, characters, dateFormatter);
    resultCount.textContent = translate('filters.result_count', {
      count: matches.length,
      selected: selectedCharacters.size,
    });
  }

  function updateMetadataMatches() {
    metadataMatches = tabs[activeIndex].runs.filter((history) => (
      (!elderFilter.value || history.elder === elderFilter.value)
      && (!navigationFilter.value || history.navigation === navigationFilter.value)
      && (!nodeFilter.value || history.node === nodeFilter.value)
    ));
    renderCharacterStats(stats, metadataMatches, runCharacters, characters, selectedCharacters, locale);
    updateResults();
  }

  function updateNodeOptions() {
    const selectedNode = nodeFilter.value;
    const navigation = navigationFilter.value;
    const nodeHistories = navigation
      ? histories.filter((history) => history.navigation === navigation)
      : histories;
    nodeFilter.innerHTML = renderFilterOptions(nodeHistories, 'node', getNodeLabel);
    if ([...nodeFilter.options].some((option) => option.value === selectedNode)) {
      nodeFilter.value = selectedNode;
    }
  }

  elderFilter.addEventListener('change', updateMetadataMatches);
  nodeFilter.addEventListener('change', updateMetadataMatches);
  navigationFilter.addEventListener('change', () => {
    updateNodeOptions();
    updateMetadataMatches();
  });
  reset.addEventListener('click', () => {
    elderFilter.value = '';
    navigationFilter.value = '';
    nodeFilter.value = '';
    selectedCharacters.clear();
    updateNodeOptions();
    updateMetadataMatches();
  });
  stats.addEventListener('click', (event) => {
    const button = event.target.closest('[data-character-id]');
    if (!button) return;
    const id = button.dataset.characterId;
    const selected = !selectedCharacters.delete(id);
    if (selected) selectedCharacters.add(id);
    if (!selected && !metadataMatches.some((history) => runCharacters.get(history).has(id))) {
      button.closest('.clear-character-stats').querySelector('summary').focus();
      renderCharacterStats(stats, metadataMatches, runCharacters, characters, selectedCharacters, locale);
    } else {
      button.setAttribute('aria-pressed', String(selected));
    }
    updateResults();
  });

  function selectTab(index, focusTab = false) {
    const changed = index !== activeIndex || !tabs[index].panel.firstElementChild;
    activeIndex = index;
    tabs.forEach(({ tab, panel }, tabIndex) => {
      const selected = index === tabIndex;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    });
    if (changed) updateMetadataMatches();
    if (focusTab) tabs[index].tab.focus();
  }

  tabs.forEach(({ tab }, index) => {
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', (event) => {
      const targets = {
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      selectTab(targets[event.key], true);
    });
  });
  selectTab(0);
}

export default async function initClearHistoriesPage(records) {
  const status = document.getElementById('clearHistoryStatus');
  const container = document.getElementById('clearHistoryGroups');
  const characters = new Map(records.map((record) => [record.character_id, record]));
  const openSkills = createSkillDialog();

  bindClearHistoryActions(container, characters, openSkills);

  try {
    const histories = await loadClearHistoryIndex();

    if (histories.length) {
      renderGroups(container, histories, characters);
      status.hidden = true;
    } else {
      status.textContent = translate('empty');
    }
  } catch (error) {
    status.textContent = translate('load_error');
    console.error('Failed to load clear histories:', error);
  }
}
