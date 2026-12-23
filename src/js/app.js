import appShared from './shared/app-shared.js';
import { ORDI18n } from './i18n.js';
import ORD_DATA from './ord_data.js';
import './shared/wc-navbar.js';
import './shared/wc-footer.js';
import './shared/wc-modal.js';

const {
  cloneData,
  markActiveNav,
  showMaintenanceNav
} = appShared;

const i18n = ORDI18n;

const PAGE_TITLE_KEYS = {
  home: 'seo.home.title',
  lookup: 'seo.lookup.title',
  tree: 'seo.tree.title',
  comp: 'seo.comp.title',
  comp_tree: 'seo.comp_tree.title',
  clear_histories: 'page.clear_histories.title',
  recommend: 'seo.recommend.title',
  patch_notes: 'page.patch_notes.title',
  maintenance: 'page.maintenance.title',
  navigation: 'page.navigation.title',
  tips: 'page.tips.title',
  downloads: 'downloads.title',
  disclaimer: 'disclaimer.title'
};

const PAGE_MODULES = {
  lookup: () => import('./pages/lookup-page.js'),
  tree: () => import('./pages/tree-page.js'),
  comp: () => import('./pages/comp-page.js'),
  comp_tree: () => import('./pages/comp-page.js').then((module) => ({ default: module.initCompTreePage })),
  clear_histories: () => import('./pages/clear-histories-page.js'),
  recommend: () => import('./pages/recommend-page.js'),
  maintenance: () => import('./pages/maintenance-page.js'),
  tips: () => import('./pages/tips-page.js'),
  patch_notes: () => import('./pages/patch-notes-page.js')
};

function initI18n() {
  if (!i18n) {
    return;
  }

  i18n.applyStaticTranslations();

  const page = document.body.dataset.page;
  const titleKey = PAGE_TITLE_KEYS[page];
  if (titleKey) {
    i18n.setPageTitle(titleKey);
  }
}

function markAppReady() {
  document.documentElement.classList.replace('no-js', 'app-ready');
}

async function initApp() {
  // 保留舊首頁帶入搜尋關鍵字的書籤與外部連結。
  if (document.body.dataset.page === 'home' && new URLSearchParams(window.location.search).has('q')) {
    const lookupUrl = new URL('lookup.html', window.location.href);
    lookupUrl.search = window.location.search;
    lookupUrl.hash = window.location.hash;
    window.location.replace(lookupUrl.href);
    return;
  }

  initI18n();
  markActiveNav();

  const records = cloneData(ORD_DATA || []);
  const page = document.body.dataset.page;
  const loadPage = PAGE_MODULES[page];

  if (loadPage) {
    try {
      const module = await loadPage();
      if (typeof module.default === 'function') {
        module.default(records);
      }
    } catch (error) {
      console.error(`Failed to load page module for "${page}":`, error);
    }
  }

  showMaintenanceNav();
  markAppReady();
}

window.addEventListener('DOMContentLoaded', initApp);
