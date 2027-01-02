// 新公告使用唯一 id，日期採 YYYY-MM-DD。
const notices = [
  {
    id: 'recommend-completion-exclusions',
    date: '2027-01-02',
    zh: {
      category: '推薦功能',
      title: '新增不計常見/不凡功能。'
    },
    en: {
      category: 'Recipe recommendations',
      title: 'Added options to exclude Common and Uncommon materials.'
    }
  },
  {
    id: 'map-2.334-zh',
    date: '2026-12-31',
    zh: {
      category: '遊戲地圖',
      title: '目前地圖版本為 v2.2334，已完成漢化。'
    },
    en: {
      category: 'Game map',
      title: 'The current map version is v2.2334. Chinese translation is complete.'
    }
  },
  {
    id: 'assistant-display',
    date: '2026-12-31',
    zh: {
      category: 'ORDR 助手',
      title: '助手異常時，請先重啟程式',
      body: '我們正在排查顯示異常的原因。若遇到此問題，請完全關閉 ORDR 助手，再重新開啟。'
    },
    en: {
      category: 'ORDR Assistant',
      title: 'Restart the assistant if the display looks wrong',
      body: 'We are investigating a display issue. If you encounter it, fully close ORDR Assistant and open it again.'
    }
  }
].sort((a, b) => b.date.localeCompare(a.date));

export function setupAnnouncements(navbar, lang) {
  const trigger = navbar.querySelector('.notice-trigger');
  const panel = navbar.querySelector('.notice-panel');
  const english = lang === 'en';
  const label = english ? 'Announcements' : '公告';
  const storageKey = 'ord_notice_seen';
  const version = notices.map(item => item.id).join(',');
  let unread = notices.length > 0;
  try {
    unread = unread && localStorage.getItem(storageKey) !== version;
  } catch {
    // 瀏覽器限制儲存時，仍可閱讀公告。
  }

  trigger.querySelector('span').textContent = label;
  trigger.classList.toggle('unread', unread);
  trigger.setAttribute('aria-label', unread ? (english ? 'New announcements' : '有新公告') : label);
  panel.innerHTML = `
    <div class="notice-header">
      <strong id="notice-heading">${label}</strong>
      <button type="button" aria-label="${english ? 'Close' : '關閉'}">×</button>
    </div>
    ${notices.map(item => {
      const message = item[lang];
      const metadata = `<small>${message.category} · <time>${item.date}</time></small>`;
      if (!message.body) {
        return `
          <div class="notice-item">
            ${metadata}
            <strong>${message.title}</strong>
          </div>
        `;
      }

      return `
        <details>
          <summary class="notice-item">
            ${metadata}
            <span class="notice-action">
              <span class="notice-expand">${english ? 'Read more' : '展開全文'}</span>
              <span class="notice-collapse">${english ? 'Collapse' : '收合'}</span>
            </span>
            <strong>${message.title}</strong>
          </summary>
          <p>${message.body}</p>
        </details>
      `;
    }).join('')}
    ${notices.length ? '' : (english ? 'No announcements' : '目前沒有公告')}
  `;

  function openPanel() {
    navbar._closeMobileMenu();
    const anchor = trigger.getBoundingClientRect();
    panel.style.setProperty('--notice-top', Math.max(8, anchor.bottom + 6) + 'px');
    panel.style.setProperty('--notice-right', Math.max(8, innerWidth - anchor.right) + 'px');
    panel.querySelectorAll('details').forEach(row => {
      row.open = false;
    });
    panel.showModal();
    panel.scrollTop = 0;
    trigger.classList.remove('unread');
    trigger.setAttribute('aria-label', label);
    try {
      localStorage.setItem(storageKey, version);
    } catch {
      // 已讀狀態僅保留於本頁。
    }
  }

  trigger.onclick = openPanel;
  panel.querySelector('button').onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target !== panel) return;
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) {
      panel.close();
    }
  };
}
