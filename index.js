// devto@latest - DEV.to API helpers (read-only + publish)
// API:
//   configure({ apiKey?, apiBase? })
//   publish({ apiKey?, apiBase?, article?, title?, bodyMarkdown?, tags?, published?, description?, canonicalUrl?, mainImage?, organizationId?, series? })
//   listArticles({ username?, page?, per_page?, tag?, tags?, top?, collection_id? })
//   listMyArticles({ apiKey?, page?, per_page? })
//   getArticle({ id })
//   getArticleBySlug({ username?, slug })
//   getUser({ userId })
//   getUserByUsername({ username })

(function(){
  const http = require('http@latest');
  const log = require('log@latest').create('devto');

  const cfg = {
    apiKey: null,
    apiBase: 'https://dev.to/api'
  };

  function configure(opts){
    if (!opts || typeof opts !== 'object') return;
    if (opts.apiKey) cfg.apiKey = String(opts.apiKey).trim();
    if (opts.apiBase) cfg.apiBase = String(opts.apiBase).replace(/\/$/, '');
  }

  function pickApiKey(override){
    return (override && String(override).trim()) ||
      cfg.apiKey ||
      sys.env.get('devto.apiKey') ||
      sys.env.get('devto.token') ||
      null;
  }

  function pickApiBase(override){
    const base = (override && String(override).trim()) ||
      cfg.apiBase ||
      sys.env.get('devto.apiBase') ||
      'https://dev.to/api';
    return String(base).replace(/\/$/, '');
  }

  function setIfMissing(target, targetKey, source, sourceKey){
    if (!source || typeof source !== 'object') return;
    if (target[targetKey] !== undefined) return;
    if (source[sourceKey] !== undefined) target[targetKey] = source[sourceKey];
  }

  function buildQuery(params){
    const parts = [];
    Object.keys(params || {}).forEach((key) => {
      const value = params[key];
      if (value === undefined || value === null || value === '') return;
      parts.push(encodeURIComponent(key) + '=' + encodeURIComponent(value));
    });
    return parts.length ? '?' + parts.join('&') : '';
  }

  function normalizeArticle(input){
    const article = (input && typeof input === 'object') ? Object.assign({}, input) : {};
    if (article.body_markdown === undefined && article.bodyMarkdown !== undefined) {
      article.body_markdown = article.bodyMarkdown;
    }
    if (article.canonical_url === undefined && article.canonicalUrl !== undefined) {
      article.canonical_url = article.canonicalUrl;
    }
    if (article.main_image === undefined && article.mainImage !== undefined) {
      article.main_image = article.mainImage;
    }
    if (article.organization_id === undefined && article.organizationId !== undefined) {
      article.organization_id = article.organizationId;
    }
    if (article.tags === undefined && article.tag_list !== undefined) {
      article.tags = article.tag_list;
    }
    if (article.tags === undefined && article.tagList !== undefined) {
      article.tags = article.tagList;
    }
    return article;
  }

  function ensureArticleFields(article, fallback){
    const out = normalizeArticle(article);
    setIfMissing(out, 'title', fallback, 'title');
    setIfMissing(out, 'body_markdown', fallback, 'bodyMarkdown');
    setIfMissing(out, 'body_markdown', fallback, 'body_markdown');
    setIfMissing(out, 'tags', fallback, 'tags');
    setIfMissing(out, 'published', fallback, 'published');
    setIfMissing(out, 'description', fallback, 'description');
    setIfMissing(out, 'canonical_url', fallback, 'canonicalUrl');
    setIfMissing(out, 'canonical_url', fallback, 'canonical_url');
    setIfMissing(out, 'main_image', fallback, 'mainImage');
    setIfMissing(out, 'main_image', fallback, 'main_image');
    setIfMissing(out, 'organization_id', fallback, 'organizationId');
    setIfMissing(out, 'organization_id', fallback, 'organization_id');
    setIfMissing(out, 'series', fallback, 'series');
    return out;
  }

  async function publish(opts = {}){
    const apiKey = pickApiKey(opts.apiKey || opts.api_key || opts.token);
    if (!apiKey) return { ok:false, error:'devto.publish: missing apiKey' };

    const apiBase = pickApiBase(opts.apiBase);
    const article = ensureArticleFields(opts.article, opts);

    const title = typeof article.title === 'string' ? article.title.trim() : '';
    const body = typeof article.body_markdown === 'string' ? article.body_markdown : '';
    if (!title || !body) {
      return { ok:false, error:'devto.publish: article requires title and body_markdown' };
    }

    const payload = { article };
    const url = apiBase + '/articles';

    try {
      const res = await http.json({
        url,
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Accept': 'application/vnd.forem.api-v1+json'
        },
        bodyObj: payload
      });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) {
        log.info('publish:ok', { status, id: json && json.id, url: json && json.url });
        return { ok:true, data: json || raw };
      }
      const errPayload = { status, body: raw, request: { url } };
      log.error('publish:fail', errPayload);
      return { ok:false, error: raw || ('devto.publish: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('publish:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function listArticles(opts = {}){
    const apiBase = pickApiBase(opts.apiBase);
    const username = opts.username || sys.env.get('devto.username') || '';
    const query = buildQuery({
      username,
      page: opts.page,
      per_page: opts.per_page,
      tag: opts.tag,
      tags: opts.tags,
      top: opts.top,
      collection_id: opts.collection_id
    });
    const url = apiBase + '/articles' + query;
    try {
      const res = await http.json({ url, method: 'GET' });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('listArticles:fail', errPayload);
      return { ok:false, error: raw || ('devto.listArticles: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('listArticles:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function listMyArticles(opts = {}){
    const apiKey = pickApiKey(opts.apiKey || opts.api_key || opts.token);
    if (!apiKey) return { ok:false, error:'devto.listMyArticles: missing apiKey' };
    const apiBase = pickApiBase(opts.apiBase);
    const query = buildQuery({
      page: opts.page,
      per_page: opts.per_page
    });
    const url = apiBase + '/articles/me' + query;
    try {
      const res = await http.json({
        url,
        method: 'GET',
        headers: { 'api-key': apiKey }
      });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('listMyArticles:fail', errPayload);
      return { ok:false, error: raw || ('devto.listMyArticles: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('listMyArticles:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function getArticle(opts = {}){
    const apiBase = pickApiBase(opts.apiBase);
    const id = opts.id;
    if (!id) return { ok:false, error:'devto.getArticle: missing id' };
    const url = apiBase + '/articles/' + encodeURIComponent(String(id));
    try {
      const res = await http.json({ url, method: 'GET' });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('getArticle:fail', errPayload);
      return { ok:false, error: raw || ('devto.getArticle: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('getArticle:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function getArticleBySlug(opts = {}){
    const apiBase = pickApiBase(opts.apiBase);
    const username = opts.username || sys.env.get('devto.username') || '';
    const slug = opts.slug || '';
    if (!username || !slug) return { ok:false, error:'devto.getArticleBySlug: missing username or slug' };
    const url = apiBase + '/articles/' + encodeURIComponent(username) + '/' + encodeURIComponent(slug);
    try {
      const res = await http.json({ url, method: 'GET' });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('getArticleBySlug:fail', errPayload);
      return { ok:false, error: raw || ('devto.getArticleBySlug: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('getArticleBySlug:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function getUser(opts = {}){
    const apiBase = pickApiBase(opts.apiBase);
    const userId = opts.userId || opts.user_id;
    if (!userId) return { ok:false, error:'devto.getUser: missing userId' };
    const url = apiBase + '/users/' + encodeURIComponent(String(userId));
    try {
      const res = await http.json({ url, method: 'GET' });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('getUser:fail', errPayload);
      return { ok:false, error: raw || ('devto.getUser: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('getUser:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  async function getUserByUsername(opts = {}){
    const apiBase = pickApiBase(opts.apiBase);
    const username = opts.username || sys.env.get('devto.username') || '';
    if (!username) return { ok:false, error:'devto.getUserByUsername: missing username' };
    const query = buildQuery({ url: username });
    const url = apiBase + '/users/by_username' + query;
    try {
      const res = await http.json({ url, method: 'GET' });
      const { status, json, raw } = res || {};
      if (status >= 200 && status < 300) return { ok:true, data: json || raw };
      const errPayload = { status, body: raw, request: { url } };
      log.error('getUserByUsername:fail', errPayload);
      return { ok:false, error: raw || ('devto.getUserByUsername: unexpected status ' + status), details: errPayload };
    } catch (err) {
      log.error('getUserByUsername:error', err && (err.message || err));
      return { ok:false, error: (err && (err.message || String(err))) || 'unknown' };
    }
  }

  module.exports = {
    configure,
    publish,
    listArticles,
    listMyArticles,
    getArticle,
    getArticleBySlug,
    getUser,
    getUserByUsername
  };
})();
