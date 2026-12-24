import { TMO_CONFIG } from './../shared/tmo-config.js';
import appShared from './../shared/app-shared.js';
import { setTomItemCount } from './recommend-storage.js';

const { TMO_TRANSFER_DATA } = appShared;

// 檢查瀏覽器是否授予指定的區域網路權限。
async function checkSitePermission(permissionName) {
  try {
    const result = await navigator.permissions.query({ name: permissionName });
    return result.state === 'granted';
  } catch (error) {
    console.error(`Error checking permission for ${permissionName}:`, error);
    return false;
  }
}

// 建立輪詢控制器，將 TMO 持有資料同步到推薦功能。
function createTmoPoller({
  indices,
  ownedCountState,
  ownedSelector,
  scheduleRecommendationsRender,
  tmoConnectStatus,
  tmoToggle,
  t,
}) {
  let tmoTimerId = null;
  let activeFetchController = null;
  let tmoFailedCount = 0;
  let pollSession = 0;
  let proxyIp = '';

  function bindLanSettings() {
    const dialog = document.getElementById('lanDialog');
    const input = document.getElementById('tmoProxyIpInput');
    if (!dialog || !input) return;

    document.querySelectorAll('[data-lan-settings]').forEach((button) => {
      button.addEventListener('click', () => {
        input.value = proxyIp;
        input.setCustomValidity('');
        dialog.showModal();
      });
    });

    dialog.querySelector('button[type="button"]').addEventListener('click', () => dialog.close());
    input.addEventListener('input', () => input.setCustomValidity(''));
    dialog.querySelector('form').addEventListener('submit', (event) => {
      const address = input.value.trim();
      const octets = address.split('.');
      const valid = octets.length === 4 && octets.every(
        part => /^(0|[1-9][0-9]{0,2})$/.test(part) && Number(part) <= 255
      );
      if (address && !valid) {
        event.preventDefault();
        input.setCustomValidity(t('lanInvalid'));
        input.reportValidity();
        return;
      }

      if (proxyIp === address) return;
      proxyIp = address;
      if (tmoToggle.checked) {
        activeFetchController?.abort();
        tmoToggle.dispatchEvent(new Event('change'));
      }
    });
  }

  function setStatus(key, state) {
    if (!tmoConnectStatus) return;
    tmoConnectStatus.removeAttribute('data-i18n');
    tmoConnectStatus.textContent = t(key);
    tmoConnectStatus.dataset.state = state;
  }

  // 取得一次 TMO 資料；啟用時安排下一次輪詢。
  async function pollTmoData() {
    if (tmoTimerId) {
      clearTimeout(tmoTimerId);
      tmoTimerId = null;
    }
    if (!tmoToggle || !tmoToggle.checked) {
      if (tmoConnectStatus) tmoConnectStatus.textContent = '';
      return;
    }

    const session = pollSession;
    const controller = new AbortController();
    activeFetchController = controller;
    const timeoutId = setTimeout(() => controller.abort(), TMO_CONFIG.requestTimeout);
    try {
      let tmoEndpoint = __TMO_API_ENDPOINT__;
      let targetAddressSpace = 'loopback';
      if (proxyIp) {
        tmoEndpoint = `https://${proxyIp}:25626/datas`;
        targetAddressSpace = 'local';
      }

      const response = await fetch(tmoEndpoint, {
        method: 'GET',
        cache: 'no-store',
        targetAddressSpace,
        signal: controller.signal,
      });
      if (session !== pollSession) return;

      if (response.ok) {
        const data = await response.json();
        if (session !== pollSession) return;
        tmoFailedCount = 0;
        setStatus('tmo.connect_success', 'connected');
        const units = data?.units;
        // 開局前可能尚未提供庫存，保留現有資料並繼續輪詢。
        if (!units || typeof units !== 'object' || Array.isArray(units)) {
          return;
        }
        const unitKeys = Object.keys(units);
        if (unitKeys.length === 0) {
          return;
        }
        if (['FOOD', 'GOLD', 'LUMBER'].every(key => units[key] === 0)
          && unitKeys.length === 3) {
          return; // 試試看最後輸掉不要清空
        }
        let effectCount = 0;
        let ownedCountsChanged = false;
        const countsByCharacter = new Map();

        // 同一角色可能有多個 TMO 代碼，先合併數量再同步庫存。
        for (const [tmoId, characterId] of TMO_TRANSFER_DATA.entries()) {
          const count = Number(units[tmoId]);
          const validCount = Number.isSafeInteger(count) && count > 0 ? count : 0;
          countsByCharacter.set(characterId, (countsByCharacter.get(characterId) || 0) + validCount);
        }

        for (const [characterId, tmoCount] of countsByCharacter) {
          const characterRecord = indices.byCharacterId.get(characterId);
          if (!characterRecord) continue;
          if (characterRecord.level === 1 || characterRecord.level === 2) {
            const current = ownedCountState[characterRecord.level].get(characterId) || 0;
            if (current === tmoCount) continue;
            effectCount += 1;
            ownedCountsChanged = true;
            if (tmoCount === 0) ownedCountState[characterRecord.level].delete(characterId);
            else ownedCountState[characterRecord.level].set(characterId, tmoCount);
          } else if (ownedSelector) {
            effectCount += setTomItemCount(ownedSelector, characterId, tmoCount);
          }
        }

        if (effectCount > 0) {
          scheduleRecommendationsRender({ renderOwnedControls: ownedCountsChanged });
        }
      } else {
        setStatus('tmo.connect_failed', 'error');
        tmoFailedCount += 1;
      }
    } catch (error) {
      if (session !== pollSession) return;
      console.error(error);
      setStatus('tmo.connect_failed', 'error');
      tmoFailedCount += 1;
    } finally {
      clearTimeout(timeoutId);
      if (session !== pollSession) return;
      activeFetchController = null;
      if (tmoFailedCount >= TMO_CONFIG.maxFailures) {
        tmoFailedCount = 0;
        tmoToggle.checked = false;
        setStatus('tmo.stop_by_failed_5_times', 'error');
      }
      if (tmoFailedCount > 0) {
        const permissionName = proxyIp ? 'local-network' : 'loopback-network';
        const hasPermission = await checkSitePermission(permissionName);
        if (session !== pollSession) return;
        if (!hasPermission && tmoConnectStatus) {
          tmoConnectStatus.textContent += `(${t('tmo.please_grant_permission')})`;
        }
      }
      if (tmoToggle.checked) {
        tmoTimerId = setTimeout(pollTmoData, TMO_CONFIG.pollInterval);
      }
    }
  }

  // 綁定開關，停用輪詢時清除計時器與請求。
  function bind() {
    if (!tmoToggle) return;
    bindLanSettings();
    tmoToggle.addEventListener('change', function onTmoToggleChange() {
      pollSession += 1;
      tmoFailedCount = 0;
      if (this.checked) {
        setStatus('recommend.mode.sync_connecting', 'connecting');
        if (tmoTimerId) clearTimeout(tmoTimerId);
        tmoTimerId = setTimeout(pollTmoData, TMO_CONFIG.initialPollDelay);
      } else {
        if (tmoTimerId) {
          clearTimeout(tmoTimerId);
          tmoTimerId = null;
        }
        if (activeFetchController) {
          activeFetchController.abort();
          activeFetchController = null;
        }
        setStatus('recommend.mode.sync_idle', 'idle');
      }
    });
  }

  return { bind, pollTmoData };
}

export { createTmoPoller };
