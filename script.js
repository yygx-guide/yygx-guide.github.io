(() => {
  'use strict';
  const cfg = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG) || {};
  const byId = id => document.getElementById(id);
  let refreshLang = () => {}; // 简繁切换初始化后由此刷新动态内容
  const valid = value => typeof value === 'string' && /^https?:\/\//i.test(value.trim()) ? value.trim() : '';
  const fullGuide = valid(cfg.fullGuideUrl);
  const guidePath = value => {
    const path = typeof value === 'string' ? value.trim() : '';
    return path.startsWith('./') ? path : valid(path);
  };
  const intro = guidePath(cfg.introUrl) || fullGuide;
  const setHref = (id,url) => { const el=byId(id);if(el){el.href=url||'#';el.dataset.empty=url?'false':'true';} };
  const appDownloadUrl = valid(cfg.appDownloadUrl);
  setHref('appDownloadLink',appDownloadUrl);
  setHref('noticeIntroLink',intro);
  setHref('trialGuideLink',guidePath(cfg.trialUrl) || intro); // 2.1 试用说明
  setHref('trialLink',valid(cfg.featureNoticeUrl) || fullGuide); // 04 功能试用须知
  setHref('licenseGuideLink',valid(cfg.licenseGuideUrl) || fullGuide);
  setHref('storeLink',valid(cfg.storeUrl)); // 授权说明弹窗中的店铺入口
  setHref('legacyPackageLink',valid(cfg.legacyPackageUrl));
  setHref('manualTutorialLink',valid(cfg.manualUrl));
  // TG 交流群不公开邀请链接，入口只展示说明弹窗。
  const faqFallback = valid(cfg.faqUrl) || fullGuide;
  setHref('faqMore',faqFallback);
  // 各问题目录可分别设置飞书章节直达链接；未设置时使用完整说明。
  const faqCategoryUrls = cfg.faqCategoryUrls || {};
  [['faqDownloadLink','download'],['faqLicenseVerifyLink','verify'],
   ['faqExportFailureLink','export'],['faqUsageLink','usage']]
    .forEach(([id,key]) => setHref(id,valid(faqCategoryUrls[key]) || faqFallback));
  ['android', 'ios', 'harmony'].forEach(key => setHref(key + 'TutorialLink', valid(cfg.tutorialUrls?.[key]) || fullGuide));
  const appDownloadLink = byId('appDownloadLink');
  const copyDownloadLink = byId('copyDownloadLink');
  const downloadHint = byId('downloadHint');
  const downloadUrlFallback = byId('downloadUrlFallback');
  if (!appDownloadUrl) {
    appDownloadLink.classList.add('is-disabled');
    appDownloadLink.setAttribute('aria-disabled','true');
    appDownloadLink.textContent = '下载地址待设置';
    copyDownloadLink.disabled = true;
    downloadHint.textContent = '下载链接尚未设置，请稍后再试。';
  }
  copyDownloadLink?.addEventListener('click', async () => {
    if (!appDownloadUrl) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(appDownloadUrl);
      downloadHint.textContent = '下载链接已复制，请粘贴到浏览器地址栏打开。';
      downloadUrlFallback.hidden = true;
    } catch (_) {
      downloadHint.textContent = '浏览器未允许自动复制，请手动复制下方链接。';
      downloadUrlFallback.textContent = appDownloadUrl;
      downloadUrlFallback.hidden = false;
    }
    refreshLang();
  });
  // 店铺恢复购买；仅在 02 授权弹窗展示链接，首页不放购买按钮。
  const putText = (id, value) => { const el=byId(id); if(el) el.textContent=value; };
  putText('heroSalesStatus', typeof cfg.homepageNotice === 'string' ? cfg.homepageNotice : '使用教程持续更新 · 操作说明同步完善');
  // 所有常用文案统一从 config.js 的 editableTexts 读取。
  // HTML 中的原文字作为脚本未加载时的备用显示，不需要日常修改。
  const editableTexts = cfg.editableTexts || {};
  document.querySelectorAll('[data-config-text]').forEach(el => {
    const segments = (el.getAttribute('data-config-text') || '').split('.');
    const value = segments.reduce((obj, key) => obj && obj[key], editableTexts);
    if (typeof value === 'string') el.textContent = value;
  });
  putText('heroUpdateNote', typeof cfg.homepageUpdate === 'string' ? cfg.homepageUpdate : '当前软件名称为「烟雨助手」 · 请下载最新版本 APP 使用');
  // 最新通知列表：前两条展示，其余自动纳入历史；全部来自 config.js 的 bulletin.items。
  const bulletinCfg = editableTexts.bulletin || {};
  const bulletinEntries = Array.isArray(bulletinCfg.items) ? bulletinCfg.items.filter(item => item && ((typeof item.title === 'string' && item.title.trim()) || (typeof item.body === 'string' && item.body.trim()))) : [];
  const latestNoticeList = byId('latestNoticeList');
  const historyNoticeList = byId('historyNoticeList');
  const historyBulletin = byId('historyBulletin');
  const historyBulletinCount = byId('historyBulletinCount');
  const textButton = (label, className) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = className;
    el.textContent = label;
    return el;
  };
  const createBulletinItem = (entry, position) => {
    const article = document.createElement('article');
    article.className = 'notice-item';
    const meta = document.createElement('div');
    meta.className = 'notice-item-meta';
    const time = document.createElement('time');
    const date = typeof entry.date === 'string' ? entry.date : '';
    time.textContent = date;
    if (/^\\d{4}[.\\/-]\\d{2}[.\\/-]\\d{2}$/.test(date)) time.dateTime = date.replace(/[.\\/]/g, '-');
    meta.appendChild(time);

    const main = document.createElement('div');
    main.className = 'notice-item-main';
    const head = document.createElement('div');
    head.className = 'notice-item-head';
    const title = document.createElement('strong');
    title.className = 'notice-item-title';
    title.textContent = typeof entry.title === 'string' ? entry.title : '通知';
    head.appendChild(title);

    const body = typeof entry.body === 'string' ? entry.body : '';
    if (body.trim()) {
      const button = textButton('展开', 'notice-item-toggle');
      button.hidden = true;
      const paragraph = document.createElement('p');
      paragraph.className = 'notice-item-text';
      paragraph.id = `notice-item-text-${position}`;
      paragraph.textContent = body;
      button.setAttribute('aria-controls', paragraph.id);
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', () => {
        const expanded = article.classList.toggle('is-expanded');
        button.textContent = expanded ? '收起' : '展开';
        button.setAttribute('aria-expanded', String(expanded));
        refreshLang();
      });
      head.appendChild(button);
      main.append(head, paragraph);
    } else {
      main.appendChild(head);
    }

    if (date) article.appendChild(meta);
    else article.classList.add('notice-item-no-date');
    article.appendChild(main);
    return article;
  };
  if (latestNoticeList && historyNoticeList && historyBulletin) {
    latestNoticeList.replaceChildren(...bulletinEntries.slice(0, 2).map((item,i) => createBulletinItem(item, i)));
    if (bulletinEntries.length === 0) {
      const empty = document.createElement('p'); empty.className = 'notice-history-empty'; empty.textContent = '暂无最新通知';
      latestNoticeList.appendChild(empty);
    }
    const older = bulletinEntries.slice(2);
    historyNoticeList.replaceChildren(...older.map((item,i) => createBulletinItem(item, i+2)));
    if (older.length === 0) {
      const empty = document.createElement('p'); empty.className = 'notice-history-empty'; empty.textContent = '暂无历史公告';
      historyNoticeList.appendChild(empty);
    }
    if (historyBulletinCount) historyBulletinCount.textContent = older.length ? `${older.length} 条` : '暂无';
    const updateNoticeTruncation = () => {
      document.querySelectorAll('.notice-item').forEach(item => {
        if (item.classList.contains('is-expanded')) return;
        const p = item.querySelector('.notice-item-text');
        const btn = item.querySelector('.notice-item-toggle');
        if (!p || !btn || !item.getClientRects().length) return;
        btn.hidden = p.scrollHeight <= p.clientHeight + 2;
      });
    };
    // 延迟一帧测量真实行数，不根据字数猜测长短；屏幕变化和历史公告展开时重新测量。
    requestAnimationFrame(updateNoticeTruncation);
    window.addEventListener('resize', updateNoticeTruncation, { passive: true });
    historyBulletin.addEventListener('toggle', () => { if (historyBulletin.open) requestAnimationFrame(updateNoticeTruncation); });
    document.fonts?.ready?.then(() => requestAnimationFrame(updateNoticeTruncation));
  }

  const purchaseBadge = byId('purchaseBadge');
  if (purchaseBadge) purchaseBadge.hidden = false;
  const modalNames = ['noticeModal','featureModal','licenseModal','exportModal','faqModal','qqCommunityModal','tgCommunityModal','internalCommunityModal','downloadModal'];
  const openModal = id => { refreshLang(); const dialog=byId(id);if(dialog&&typeof dialog.showModal==='function')dialog.showModal(); };
  document.querySelectorAll('[data-modal]').forEach(el => el.addEventListener('click', () => {
    // 从每日公告打开 TG 说明时，先关闭每日公告，避免两个弹窗叠在一起。
    if (el.id === 'dailyAnnouncementTgLink') byId('dailyAnnouncementModal')?.close();
    openModal(el.dataset.modal);
  }));
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelectorAll('[data-close]').forEach(el=>el.addEventListener('click',()=>dialog.close()));
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  });
  const themeBtn=byId('themeButton');
  const applyTheme=theme=>{
    const care=theme==='care';document.documentElement.dataset.theme=care?'care':'bright';
    themeBtn.textContent=care?'☀ 明亮':'☾ 护眼';themeBtn.setAttribute('aria-label',care?'切换明亮主题':'切换护眼主题');
    themeBtn.setAttribute('aria-pressed',String(care));
    refreshLang();
  };
  applyTheme('bright');
  themeBtn.addEventListener('click',()=>applyTheme(document.documentElement.dataset.theme==='care'?'bright':'care'));

  // 简繁切换：离线转换，既支持现有文案，也支持以后自行修改的大多数中文文本。
  // 不改 HTML 结构，不访问外部翻译接口；偏好仅保存在当前浏览器。
  const trad = typeof GX_TRADITIONAL_MAP !== 'undefined' ? GX_TRADITIONAL_MAP : {phrases:{},chars:{}};
  const sourceNodes = new WeakMap();
  const sourceAttrs = new WeakMap();
  const titleOriginal = document.title;
  let language = 'simplified';
  const toTraditional = value => {
    const result = Object.prototype.hasOwnProperty.call(trad.phrases, value)
      ? trad.phrases[value]
      : Array.from(value, char => trad.chars[char] || char).join('');
    // ICU 通用繁体中的个别大陆用字，调整为更常见的繁体界面用字。
    return result.replace(/游戲/g,'遊戲').replace(/賬號/g,'帳號').replace(/軟件/g,'軟體');
  };
  const convert = source => language === 'traditional' ? toTraditional(source) : source;
  refreshLang = () => {
    document.documentElement.lang = language === 'traditional' ? 'zh-Hant' : 'zh-CN';
    document.title = convert(titleOriginal);
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.parentElement?.closest('script,style,noscript,.lang-switch')) continue;
      let record = sourceNodes.get(node);
      if (!record || record.display !== node.nodeValue) record = {source:node.nodeValue,display:node.nodeValue};
      const display = convert(record.source);
      if (node.nodeValue !== display) node.nodeValue = display;
      record.display = display;
      sourceNodes.set(node, record);
    }
    document.querySelectorAll('[aria-label],[alt],[title],meta[name="description"]').forEach(el => {
      if (el.closest('.lang-switch')) return;
      const old = sourceAttrs.get(el) || {};
      const updated = {...old};
      for (const name of ['aria-label','alt','title','content']) {
        if (!el.hasAttribute(name) || (name === 'content' && el.tagName !== 'META')) continue;
        const current = el.getAttribute(name);
        const record = old[name]?.display === current ? old[name] : {source:current,display:current};
        const display = convert(record.source);
        if (current !== display) el.setAttribute(name,display);
        updated[name] = {source:record.source,display};
      }
      sourceAttrs.set(el, updated);
    });
    document.querySelectorAll('.lang-option').forEach(button => {
      const active = button.dataset.lang === language;
      button.setAttribute('aria-pressed',String(active));
    });
  };
  try { language = localStorage.getItem('guanxing-language') === 'traditional' ? 'traditional' : 'simplified'; } catch (_) { /* 隐私模式可能禁用存储 */ }
  document.querySelectorAll('.lang-option').forEach(button => button.addEventListener('click', () => {
    language = button.dataset.lang === 'traditional' ? 'traditional' : 'simplified';
    try { localStorage.setItem('guanxing-language',language); } catch (_) {}
    refreshLang();
  }));
  refreshLang();

  // 版本更新弹窗：日期、标题及两条重点内容统一从 config.js 读取。
  // 强调文字使用 DOM 节点创建，不通过 innerHTML 注入配置内容。
  const releaseNoticeConfig = editableTexts.announcement || {};
  const releaseDate = byId('dailyAnnouncementDate');
  if (releaseDate && typeof releaseNoticeConfig.date === 'string') {
    const announcementDate = releaseNoticeConfig.date.trim();
    releaseDate.textContent = announcementDate;
    const announcementMeta = releaseDate.closest('.daily-announcement-meta');
    if (announcementMeta) announcementMeta.hidden = !announcementDate;
    if (/^\\d{4}[.-]\\d{2}[.-]\\d{2}$/.test(announcementDate)) {
      releaseDate.dateTime = announcementDate.replace(/\\./g, '-');
    }
  }
  putText('dailyAnnouncementTitle',
    typeof releaseNoticeConfig.title === 'string' ? releaseNoticeConfig.title : '0.3.30 版本功能更新');
  const releaseCopy = byId('dailyAnnouncementCopy');
  if (releaseCopy && Array.isArray(releaseNoticeConfig.items)) {
    const releaseParagraphs = releaseNoticeConfig.items.slice(0, 2)
      .filter(item => item && typeof item === 'object')
      .map((item, index) => {
        const paragraph = document.createElement('p');
        paragraph.className = index === 0 ? 'announcement-feature announcement-feature-primary' : 'announcement-feature';
        if (typeof item.prefix === 'string') paragraph.appendChild(document.createTextNode(item.prefix));
        if (typeof item.emphasis === 'string' && item.emphasis) {
          const emphasis = document.createElement('strong');
          emphasis.textContent = item.emphasis;
          paragraph.appendChild(emphasis);
        }
        if (typeof item.suffix === 'string') paragraph.appendChild(document.createTextNode(item.suffix));
        return paragraph;
      });
    releaseCopy.replaceChildren(...releaseParagraphs);
  }

  const releaseDismiss = byId('dailyAnnouncementDismiss');
  if (releaseDismiss) {
    releaseDismiss.textContent = typeof releaseNoticeConfig.moreLabel === 'string' ? releaseNoticeConfig.moreLabel : '···';
    const dismissLabel = typeof releaseNoticeConfig.moreAriaLabel === 'string'
      ? releaseNoticeConfig.moreAriaLabel : '关闭版本更新';
    releaseDismiss.setAttribute('aria-label', dismissLabel);
    releaseDismiss.title = dismissLabel;
    releaseDismiss.addEventListener('click', () => byId('dailyAnnouncementModal')?.close());
  }
  refreshLang();

  // 首页最新通知仅在一个新版本首次展示后轻柔提示一次；按版本记录，不会每次刷新都闪动。
  const releaseVersion = typeof releaseNoticeConfig.version === 'string' ? releaseNoticeConfig.version : '';
  const releaseBoard = byId('latestBulletin');
  const releaseHighlightKey = releaseVersion ? `guanxing-home-highlighted-${releaseVersion}` : '';
  let releaseAlreadyHighlighted = false;
  if (releaseHighlightKey) {
    try { releaseAlreadyHighlighted = localStorage.getItem(releaseHighlightKey) === '1'; }
    catch (_) {
      try { releaseAlreadyHighlighted = sessionStorage.getItem(releaseHighlightKey) === '1'; } catch (_) {}
    }
  }
  const highlightReleaseBoard = () => {
    if (!releaseBoard || !releaseHighlightKey || releaseAlreadyHighlighted) return;
    releaseAlreadyHighlighted = true;
    try { localStorage.setItem(releaseHighlightKey, '1'); }
    catch (_) { try { sessionStorage.setItem(releaseHighlightKey, '1'); } catch (_) {} }
    releaseBoard.classList.remove('is-release-highlight');
    void releaseBoard.offsetWidth;
    releaseBoard.classList.add('is-release-highlight');
  };

  // 最新公告：每次打开或刷新网页时显示，不依赖登录或本地存储。
  const dailyAnnouncement = byId('dailyAnnouncementModal');
  if (dailyAnnouncement) dailyAnnouncement.addEventListener('close', highlightReleaseBoard);
  if (cfg.dailyAnnouncementEnabled !== false &&
      dailyAnnouncement &&
      typeof dailyAnnouncement.showModal === 'function' &&
      !dailyAnnouncement.open) {
    dailyAnnouncement.showModal();
  } else {
    highlightReleaseBoard();
  }

  // 未配置链接时不执行空白跳转。
  document.querySelectorAll('a[data-empty="true"]').forEach(a=>a.addEventListener('click',e=>e.preventDefault()));
})();
