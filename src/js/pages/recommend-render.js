import { getSkills, SKILL_ICON } from '../shared/skill-description.js';
import { formatSkillLabelsWithValues } from './recommend-algorithm.js';

const actionIcon = (paths) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
const ACTION_ICONS = {
  upward: actionIcon('<path d="M12 20v-7M5 10V5h14v5M5 5v-2M19 5V3M12 13V5"/><path d="m9 16 3-3 3 3"/>'),
  pin: actionIcon('<path d="M9 3h6M9 3v6l-3 3v3h12v-3l-3-3V3M12 15v7"/>'),
  dismiss: actionIcon('<path d="m6 6 12 12M18 6 6 18"/>')
};

const characterPortraits = new Map([
  ['7-1', '7-1-flat.webp'],
  ['7-2', '7-2-flat.webp'],
  ['7-3', '7-3-flat.webp'],
  ['7-4', '7-4-flat.webp'],
  ['7-5', '7-5-flat.webp'],
  ['7-6', '7-6-flat.webp'],
  ['9-1', '9-1-flat.webp'],
  ['9-2', '9-2-flat.webp'],
  ['9-3', '9-3-flat.webp'],
  ['9-4', '9-4-flat.webp'],
  ['9-5', '9-5-flat.webp'],
  ['9-6', '9-6-flat.webp'],
  ['9-7', '9-7-flat.webp'],
  ['9-8', '9-8-flat.webp'],
  ['9-9', '9-9-flat.webp'],
  ['9-10', '9-10-flat.webp'],
  ['10-2', '10-2-flat.webp'],
  ['10-3', '10-3-flat.webp'],
  ['10-4', '10-4-flat.webp'],
  ['10-6', '10-6-flat.webp'],
  ['10-7', '10-7-flat.webp'],
  ['10-8', '10-8-flat.webp'],
  ['10-10', '10-10-flat.webp'],
  ['10-11', '10-11-flat.webp'],
  ['10-12', '10-12-flat.webp'],
  ['10-13', '10-13-flat.webp'],
  ['10-14', '10-14-flat.webp'],
  ['10-15', '10-15-flat.webp'],
  ['10-16', '10-16-flat.webp'],
  ['10-17', '10-17-flat.webp'],
  ['10-18', '10-18-flat.webp'],
  ['10-19', '10-19-flat.webp'],
  ['10-20', '10-20-flat.webp'],
  ['10-21', '10-21-flat.webp'],
  ['10-22', '10-22-flat.webp'],
  ['10-23', '10-23-flat.webp'],
  ['10-24', '10-24-flat.webp'],
  ['10-25', '10-25-flat.webp'],
  ['10-26', '10-26-flat.webp'],
  ['10-27', '10-27-flat.webp'],
  ['10-28', '10-28-flat.webp'],
  ['10-29', '10-29-flat.webp'],
  ['10-30', '10-30-flat.webp'],
  ['10-31', '10-31-flat.webp'],
  ['10-32', '10-32-flat.webp'],
  ['10-33', '10-33-flat.webp'],
  ['10-34', '10-34-flat.webp'],
  ['10-35', '10-35-flat.webp'],
  ['10-36', '10-36-flat.webp'],
  ['11-1', '11-1-flat.webp'],
  ['11-2', '11-2-flat.webp'],
  ['11-3', '11-3-flat.webp'],
  ['11-4', '11-4-flat.webp'],
  ['11-5', '11-5-flat.webp'],
  ['11-6', '11-6-flat.webp'],
  ['11-7', '11-7-flat.webp'],
  ['11-8', '11-8-flat.webp'],
  ['11-9', '11-9-flat.webp'],
  ['11-11', '11-11-flat.webp'],
  ['11-12', '11-12-flat.webp'],
  ['11-13', '11-13-flat.webp'],
  ['12-1', '12-1-flat.webp'],
  ['12-2', '12-2-flat.webp'],
  ['12-3', '12-3-flat.webp'],
  ['12-4', '12-4-flat.webp'],
  ['12-5', '12-5-flat.webp'],
  ['12-6', '12-6-flat.webp'],
  ['12-8', '12-8-flat.webp'],
  ['12-9', '12-9-flat.webp'],
  ['12-10', '12-10-flat.webp'],
  ['12-11', '12-11-flat.webp'],
  ['12-12', '12-12-flat.webp'],
  ['12-13', '12-13-flat.webp'],
  ['18-1', '18-1-flat.webp'],
  ['18-2', '18-2-flat.webp'],
  ['18-3', '18-3-flat.webp'],
  ['18-4', '18-4-flat.webp'],
  ['18-5', '18-5-flat.webp'],
  ['18-6', '18-6-flat.webp'],
  ['18-7', '18-7-flat.webp'],
  ['18-8', '18-8-flat.webp'],
  ['18-9', '18-9-flat.webp'],
  ['18-10', '18-10-flat.webp'],
  ['18-11', '18-11-flat.webp'],
  ['18-12', '18-12-flat.webp'],
  ['18-13', '18-13-flat.webp'],
  ['18-14', '18-14-flat.webp'],
  ['23-1', '23-1-flat.webp'],
  ['23-2', '23-2-flat.webp'],
  ['23-3', '23-3-flat.webp'],
  ['23-4', '23-4-flat.webp'],
]);

function renderRecommendationPortrait(record) {
  const portrait = characterPortraits.get(record.character_id);
  if (!portrait) return '';

  return `<img class="recommend-character-portrait" src="/resource/character-portraits/${portrait}"
    width="32" height="32" loading="lazy" decoding="async" alt="">`;
}

function renderKeyCode(keyCode, escapeHtml, translate) {
  if (!keyCode) return '';
  const code = escapeHtml(keyCode);
  const label = escapeHtml(translate('recommend.copy_code'));
  return `<button type="button" class="recommend-key-code" data-copy-key-code="${code}" title="${label}" aria-label="${label} (${code})">(${code})</button>`;
}

function renderRecommendationActionButtons(record, escapeHtml, translate, isPinned, canDismiss = false) {
  const action = (data, label, icon, extra = '') => `<button type="button" class="recommend-card-action ${data === 'pinned-character' ? 'pinned-character-btn' : ''}" data-${data}="${escapeHtml(record.character_id)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}" ${extra}>${icon}</button>`;
  return `
    ${getSkills(record).length ? action('view-skills', translate('recommend.actions.skills'), SKILL_ICON, 'aria-haspopup="dialog"') : ''}
    ${action('pinned-character', translate(isPinned ? 'recommend.actions.unpin' : 'recommend.actions.pin'), ACTION_ICONS.pin, `aria-pressed="${Boolean(isPinned)}"`)}
    ${canDismiss ? action('dismiss-character', translate('recommend.actions.dismiss'), ACTION_ICONS.dismiss) : ''}
  `;
}

function renderRecommendationActions(record, indices, getDisplayName, escapeHtml, translate, isPinned, canDismiss) {
  return `<div class="recommend-card-actions">
    ${renderUpwardCharacterAction(record, indices, getDisplayName, escapeHtml, translate)}
    ${renderRecommendationActionButtons(record, escapeHtml, translate, isPinned, canDismiss)}
  </div>`;
}

// 顯示推薦角色的直接材料，並標示已擁有的材料。
function renderMaterialPreview(record, inventory, indices, getDisplayName, escapeHtml) {
  const materials = record.materials || [];
  if (!materials.length) return '<span class="muted">無</span>';

  return materials.map((material) => {
    const childRecord = indices.byCharacterId.get(material.material_id);
    const label = childRecord ? getDisplayName(childRecord) : material.material_id;
    const levelClass = childRecord ? `badge-${childRecord.level}` : 'badge-0';
    const owned = childRecord && (inventory.get(childRecord.character_id) || 0) > 0;
    return `
      <span class="recommend-material-chip badge ${levelClass}">
        <span class="recommend-material-chip-label">${escapeHtml(label)}</span>
        ${owned ? '<span class="recommend-owned-mark" aria-label="已擁有">✓</span>' : ''}
      </span>
    `;
  }).join('');
}

function getParentRecords(record, indices) {
  const parents = indices.parentMap.get(record.character_id) || [];
  return [...new Map(parents.map((parent) => [parent.character_id, parent])).values()];
}

function renderPinnedCharacters(characterIds, byCharacterId, getDisplayName, escapeHtml, translate) {
  const items = characterIds.map((characterId) => {
    const record = byCharacterId.get(characterId);
    if (!record) return '';

    const name = getDisplayName(record);
    const removeLabel = escapeHtml(translate('recommend.remove_pinned_character', { name }));
    return `
      <li>
        <span class="text-lv-${record.level}">${escapeHtml(name)}</span>
        <button type="button" class="secondary" data-remove-pinned-character="${escapeHtml(characterId)}"
          aria-label="${removeLabel}" title="${removeLabel}">×</button>
      </li>
    `;
  }).join('');

  return items
    ? `<ul class="recommend-pinned-characters">${items}</ul>`
    : `<p>${escapeHtml(translate('recommend.no_pinned_characters'))}</p>`;
}

function renderRecommendationMeta(record, getSkillTypeLabel, escapeHtml) {
  const skillLabels = formatSkillLabelsWithValues(record.skill_types, record.skill_values, getSkillTypeLabel);
  const remark = String(record.remark ?? '').trim();
  if (skillLabels.length === 0 && !remark) {
    return '';
  }

  return `
    <div class="recommend-card-meta">
      ${skillLabels.length ? `<span class="badge-skill-type">${skillLabels.map(escapeHtml).join(' / ')}</span>` : ''}
      ${remark ? `<span>${escapeHtml(remark)}</span>` : ''}
    </div>
  `;
}

function renderSelectionProgress(progressLabel, percent) {
  return `
    <div class="recommend-owned-upward-progress">
      <progress max="100" ${percent === undefined ? '' : `value="${percent}"`} aria-label="${progressLabel}"></progress>
      <span aria-hidden="true">${percent === undefined ? '' : `${percent}%`}</span>
    </div>
  `;
}

function renderFilterOverviewList(candidates, getLevelLabel, getDisplayName, escapeHtml, translate) {
  if (candidates.length === 0) {
    return `<p class="empty-state">${escapeHtml(translate('recommend.filter_overview.empty'))}</p>`;
  }

  const rowsByLevel = new Map();
  candidates.forEach(({ record, completionRatio }) => {
    const { level } = record;
    const rows = rowsByLevel.get(level) || [];
    const complete = completionRatio >= 1;
    const percent = complete ? 100 : Math.min(99, Math.round(completionRatio * 100));
    const name = escapeHtml(getDisplayName(record));
    rows.push(`
      <li>
        <button type="button" data-overview-id="${escapeHtml(record.character_id)}" aria-haspopup="dialog"
          title="${name} · ${percent}%" style="--completion: ${percent}%">
          <span>${name}</span>
          ${complete ? '<strong>✓</strong>' : ''}
        </button>
      </li>
    `);
    rowsByLevel.set(level, rows);
  });

  // 同欄的稀有度仍各自排序，隱藏其中一組時保留其餘分組。
  const sharedColumns = [[7, 8, 9], [11, 12], [16, 18, 23]];
  const columns = new Map();
  rowsByLevel.forEach((rows, level) => {
    const group = sharedColumns.find((levels) => levels.includes(level));
    const column = group ? group[0] : level;
    const sections = columns.get(column) || [];
    sections.push(`
      <section class="recommend-filter-overview-group">
        <h3 class="badge-${level}">${escapeHtml(getLevelLabel(level))} · ${rows.length}</h3>
        <ul class="recommend-filter-overview-list">${rows.join('')}</ul>
      </section>
    `);
    columns.set(column, sections);
  });

  return [...columns.values()].map((sections) =>
    `<div class="overview-column">${sections.join('')}</div>`
  ).join('');
}

function renderOwnedUpwardList(ownedRecords, indices, getLevelLabel, getDisplayName, escapeHtml, translate) {
  const progressLabel = escapeHtml(translate('recommend.owned_upward.progress'));
  return ownedRecords.map((record) => {
    const parents = getParentRecords(record, indices);
    const options = parents.map((parent) => `
      <li>
        <label>
          <input type="checkbox" name="upwardTarget" value="${escapeHtml(parent.character_id)}">
          <span>
            ${escapeHtml(getDisplayName(parent))}
            <span class="recommend-owned-upward-rarity">${escapeHtml(getLevelLabel(parent.level))}</span>
          </span>
        </label>
        ${renderSelectionProgress(progressLabel)}
      </li>
    `).join('');

    return `
      <details>
        <summary>
          ${escapeHtml(getDisplayName(record))}
          <span class="recommend-owned-upward-rarity">${escapeHtml(getLevelLabel(record.level))}</span>
        </summary>
        ${options ? `<ul>${options}</ul>` : `<p>${escapeHtml(translate('tree.noUpwardEmpty'))}</p>`}
      </details>
    `;
  }).join('');
}

// 產生推薦角色的上層角色 tooltip；沒有上層角色時不產生控制項。
function renderUpwardCharacterAction(record, indices, getDisplayName, escapeHtml, translate) {
  const parentRecords = getParentRecords(record, indices);
  if (parentRecords.length === 0) {
    return '';
  }

  const namesMarkup = `
    <ul class="recommend-upward-names">
      ${parentRecords
        .map((parent) => `
          <li>
            <span class="recommend-upward-level-dot badge-${parent.level}" aria-hidden="true"></span>
            <span>${escapeHtml(getDisplayName(parent) || parent.character_id)}</span>
          </li>
        `)
        .join('')}
    </ul>
  `;

  return `
    <div class="recommend-upward-tooltip">
      <button
        type="button"
        class="recommend-card-action recommend-upward-btn"
        aria-label="${escapeHtml(translate('tree.upwardShow'))}"
        title="${escapeHtml(translate('tree.upwardShow'))}"
        aria-describedby="recommend-upward-tooltip-${escapeHtml(record.character_id)}"
      >${ACTION_ICONS.upward}</button>
      <div
        id="recommend-upward-tooltip-${escapeHtml(record.character_id)}"
        class="recommend-upward-list"
        role="tooltip"
      >
        <span class="recommend-upward-list-label">${escapeHtml(translate('tree.upwardLabel'))}</span>
        ${namesMarkup}
      </div>
    </div>
  `;
}

// 只產生下一層材料；更深的分支由展開事件載入。
function renderMaterialTree(
  record,
  inventory,
  indices,
  getLevelLabel,
  getDisplayName,
  escapeHtml,
  trail = new Set(),
  parentPath = '',
  getMaterialCompletion = null,
  translate
) {
  const materials = record.materials || [];
  if (!materials.length) return '';

  return materials.map((material, index) => {
    const currentSegment = `${material.material_id}_${index}`;
    const treeKey = parentPath ? `${parentPath}/${currentSegment}` : currentSegment;
    const childRecord = indices.byCharacterId.get(material.material_id);
    if (!childRecord) {
      return `
        <li>
          <div class="recommend-material-row recommend-material-row--missing">
            <span class="badge badge-0">${escapeHtml(material.material_id)}</span>
            <span class="muted">未找到材料資料</span>
          </div>
        </li>
      `;
    }

    const owned = (inventory.get(childRecord.character_id) || 0) > 0;
    // 每列獨立計算進度，回呼共用本輪推薦的快取。
    const progressClass = getMaterialCompletion ? ' recommend-material-row--progress' : '';
    const progressStyle = getMaterialCompletion
      ? ` style="--material-completion: ${((owned ? 1 : getMaterialCompletion(childRecord.character_id)) * 100).toFixed(2)}%;"`
      : '';
    const ownedMark = owned ? '<span class="recommend-owned-mark" aria-label="已擁有">✓</span>' : '';
    const summaryContent = `
      <span class="recommend-material-chip badge badge-${childRecord.level}">${escapeHtml(getLevelLabel(childRecord.level))}</span>
      <strong class="recommend-material-name">
        ${escapeHtml(getDisplayName(childRecord))}
        ${renderKeyCode(childRecord.key_code, escapeHtml, translate)}
      </strong>
      ${ownedMark}
    `;

    if (childRecord.level > 1 && (childRecord.materials || []).length && !trail.has(childRecord.character_id)) {
      return `
        <li>
          <details class="branch-details recommend-material-branch" data-tree-key="${escapeHtml(treeKey)}" data-character-id="${escapeHtml(childRecord.character_id)}">
            <summary class="branch-summary recommend-material-row${progressClass}"${progressStyle}>
              ${summaryContent}
              <span class="branch-toggle-hint">
                <img width="16" height="16" src="/resource/arrow_drop_down.svg" alt="">
              </span>
            </summary>
            <div data-material-tree-container></div>
          </details>
        </li>
      `;
    }

    return `
      <li>
        <div class="recommend-material-row recommend-material-row--leaf${progressClass}"${progressStyle}>
          ${summaryContent}
        </div>
      </li>
    `;
  }).join('');
}

// 產生用於調整等級 1/2 持有數量的加減卡片。
function renderOwnedCountCard(record, count, level, getDisplayName, escapeHtml) {
  const safeCount = Math.max(0, Number(count) || 0);
  return `
    <article class="recommend-count-card ${safeCount > 0 ? 'is-owned' : ''}" data-owned-card="${escapeHtml(record.character_id)}" data-owned-level="${level}">
      <div class="recommend-count-card-top">
        <span class="recommend-count-label">${escapeHtml(getDisplayName(record))}</span>
      </div>
      <div class="recommend-count-stepper">
        <button type="button" class="recommend-stepper-btn" data-owned-id="${escapeHtml(record.character_id)}" data-owned-delta="-1" aria-label="減少 1">−</button>
        <span class="recommend-count-value">${safeCount}</span>
        <button type="button" class="recommend-stepper-btn" data-owned-id="${escapeHtml(record.character_id)}" data-owned-delta="1" aria-label="增加 1">+</button>
      </div>
    </article>
  `;
}

export {
  renderRecommendationPortrait,
  renderKeyCode,
  renderRecommendationActions,
  renderRecommendationActionButtons,
  renderRecommendationMeta,
  renderMaterialPreview,
  renderPinnedCharacters,
  renderFilterOverviewList,
  renderOwnedUpwardList,
  renderUpwardCharacterAction,
  renderMaterialTree,
  renderOwnedCountCard,
};
