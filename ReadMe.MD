# module/devto - V8 module

Share and read DEV.to content from workflows without needing a full SDK. This module keeps the surface area small while covering common tasks like listing articles or publishing a new post.

It is designed for automation-friendly flows that run inside Instago's V8 runtime. Learn more at https://instago.ai.

## Technical reference

Exports:
- `configure({ apiKey?, apiBase? })`
- `publish({ apiKey?, apiBase?, article?, title?, bodyMarkdown?, tags?, published?, description?, canonicalUrl?, mainImage?, organizationId?, series? })`
- `listArticles({ username?, page?, per_page?, tag?, tags?, top?, collection_id? })`
- `listMyArticles({ apiKey?, page?, per_page? })`
- `getArticle({ id })`
- `getArticleBySlug({ username?, slug })`
- `getUser({ userId })`
- `getUserByUsername({ username })`

Usage:
- All functions return `{ ok, data, error }`.
- `publish` accepts either `article` (DEV.to shape) or top-level fields like `title` and `bodyMarkdown`.
- `listArticles` and `getArticleBySlug` can use `username` from env when omitted.

Configuration:
- Optional env keys: `devto.apiKey`, `devto.token`, `devto.apiBase`, `devto.username`

Examples:
```js
const devto = require('devto@latest');

const list = await devto.listArticles({ username: 'guilhermecheng' });
```

```js
const devto = require('devto@latest');

const res = await devto.publish({
  apiKey: env.DEVTO_API_KEY,
  title: 'Hello DEV',
  bodyMarkdown: '# Hello\nThis is an article.',
  tags: ['devto', 'automation'],
  published: true
});
```
