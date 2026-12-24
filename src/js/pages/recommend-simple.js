import {
  renderKeyCode,
  renderMaterialPreview,
  renderRecommendationActions,
  renderRecommendationPortrait,
} from './recommend-render.js';

function createSimpleRarityFilter(container, tabsContainer, options, escapeHtml, translate, onChange) {
  const selectedLevels = new Set();
  let activeLevel = null;
  container.innerHTML = `
    ${options.map(({ value, label }) => `
      <button type="button" class="recommend-simple-rarity-button text-lv-${value}" data-rarity="${value}">
        ${escapeHtml(label)}
      </button>
    `).join('')}
  `;

  const buttons = container.querySelectorAll('[data-rarity]');
  const updateSelection = () => {
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(selectedLevels.has(Number(button.dataset.rarity))));
    });
  };

  const updateActiveTab = () => {
    tabsContainer.querySelectorAll('[data-result-rarity]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.resultRarity === String(activeLevel)));
    });
  };

  const renderTabs = () => {
    const selectedOptions = options.filter(({ value }) => selectedLevels.has(value));
    const canMerge = selectedOptions.length > 1;
    if (!(activeLevel === 'merged' ? canMerge : selectedLevels.has(activeLevel))) {
      activeLevel = selectedOptions[0]?.value ?? null;
    }

    tabsContainer.hidden = selectedOptions.length === 0;
    const rarityTabs = selectedOptions.map(({ value, label }) => `
      <button type="button" class="recommend-simple-result-tab" data-result-rarity="${value}">
        ${escapeHtml(label)}
      </button>
    `).join('');
    tabsContainer.innerHTML = `
      ${canMerge ? `<button type="button" class="recommend-simple-result-tab" data-result-rarity="merged">${escapeHtml(translate('recommend.simple.merged'))}</button>` : ''}
      ${rarityTabs}
    `;
    updateActiveTab();
  };

  container.addEventListener('click', (event) => {
    const button = event.target.closest('[data-rarity]');
    if (!button || !container.contains(button)) return;

    const level = Number(button.dataset.rarity);
    if (selectedLevels.has(level)) {
      selectedLevels.delete(level);
    } else {
      selectedLevels.add(level);
    }

    updateSelection();
    renderTabs();
    onChange();
  });

  tabsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('[data-result-rarity]');
    if (!button || !tabsContainer.contains(button)) return;

    activeLevel = button.dataset.resultRarity === 'merged' ? 'merged' : Number(button.dataset.resultRarity);
    updateActiveTab();
    onChange();
  });

  updateSelection();
  renderTabs();
  return {
    getActiveLevels: () => {
      if (activeLevel === 'merged') return [...selectedLevels];
      return activeLevel === null ? [] : [activeLevel];
    },
  };
}

function renderSimpleRanking(recommendations, {
  compareCompletion,
  indices,
  getDisplayName,
  getLevelLabel,
  escapeHtml,
  translate,
}) {
  const { inventory, resultGroups, selectedTargetLevels } = recommendations;
  if (selectedTargetLevels.length === 0) {
    return `<div class="empty-state">${escapeHtml(translate('recommend.noTargetRaritySelected'))}</div>`;
  }

  const candidates = resultGroups.flatMap(({ candidates }) => candidates).sort(compareCompletion);
  if (candidates.length === 0) {
    return `<div class="empty-state">${escapeHtml(translate('recommend.simple.empty'))}</div>`;
  }

  const pinned = candidates.filter(({ isPinned }) => isPinned);
  const unpinned = candidates.filter(({ isPinned }) => !isPinned);
  const groups = [{ candidates: unpinned }];
  if (pinned.length > 0) {
    groups.unshift({ title: translate('recommend.action.pins'), candidates: pinned });
  }

  const renderRow = ({ record, completionRatio, requiredCounts, requiredText, excessCounts, excessText, isPinned }) => {
    const completion = Math.max(0, Math.min(1, Number(completionRatio) || 0));
    const percent = Math.round(completion * 100);
    const characterId = escapeHtml(record.character_id);
    return `
      <details class="recommend-ranking-row recommend-material-details" data-tree-key="${characterId}"
        data-character-id="${characterId}" style="--ranking-completion: ${completion * 100}%">
        <summary class="recommend-ranking-summary">
          <span class="recommend-ranking-character">
            ${renderRecommendationPortrait(record)}
            <span class="recommend-ranking-character-text">
              <strong>${escapeHtml(getDisplayName(record))} ${renderKeyCode(record.key_code, escapeHtml, translate)}</strong>
              <span class="recommend-ranking-rarity badge badge-${record.level}">${escapeHtml(getLevelLabel(record.level))}</span>
            </span>
          </span>
          <span class="recommend-ranking-progress">
            <span class="recommend-ranking-track" aria-hidden="true"><span></span></span>
            <span class="recommend-ranking-percent" aria-label="${escapeHtml(translate('recommend.simple.completion'))} ${percent}%">${percent}%</span>
          </span>
          <span class="recommend-ranking-materials">
            ${renderMaterialPreview(record, inventory, indices, getDisplayName, escapeHtml)}
          </span>
          ${renderRecommendationActions(record, indices, getDisplayName, escapeHtml, translate, isPinned)}
          <span class="recommend-ranking-chevron" aria-hidden="true"></span>
          ${requiredCounts.size > 0 || excessCounts.size > 0 ? `
            <span class="recommend-ranking-statuses">
              ${requiredCounts.size > 0 ? `<span class="recommend-ranking-shortage">${escapeHtml(translate('recommend.needMaterials'))}: ${escapeHtml(requiredText)}</span>` : ''}
              ${excessCounts.size > 0 ? `<span class="recommend-ranking-excess">${escapeHtml(translate('recommend.excessMaterials'))}: ${escapeHtml(excessText)}</span>` : ''}
            </span>
          ` : ''}
        </summary>
        <div class="recommend-ranking-detail">
          <div data-material-tree-container></div>
        </div>
      </details>
    `;
  };

  return `
    <div class="recommend-ranking" data-single-rarity="${selectedTargetLevels.length === 1}">
      <div class="recommend-ranking-header" aria-hidden="true">
        <span>${escapeHtml(translate('recommend.simple.character'))}</span>
        <span>${escapeHtml(translate('recommend.simple.completion'))} ↓</span>
        <span>${escapeHtml(translate('materials'))}</span>
      </div>
      ${groups.filter((group) => group.candidates.length > 0).map((group) => `
        ${group.title ? `<h3 class="recommend-ranking-group-title">${escapeHtml(group.title)}</h3>` : ''}
        ${group.candidates.map(renderRow).join('')}
      `).join('')}
    </div>
  `;
}

export { createSimpleRarityFilter, renderSimpleRanking };
