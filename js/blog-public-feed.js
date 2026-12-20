/* Read-only editorial feed; the database exposes only published rows by RLS. */
(() => {
  'use strict';
  const endpoint = new URL('https://hfckqnhdqsvfsteaicja.supabase.co/rest/v1/blog_editor_posts');
  const publishableKey = 'sb_publishable_834r3bRfozhy_H9IUwZQIA_x_ZGOgjR';
  endpoint.searchParams.set('select', 'id,date,text,kind,announce');
  endpoint.searchParams.set('order', 'date.desc,id.asc');
  endpoint.searchParams.set('limit', '100');

  function isPost(row) {
    return row && typeof row.id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(row.id) &&
      typeof row.date === 'string' && Number.isFinite(Date.parse(row.date)) &&
      typeof row.text === 'string' && row.text.trim() && (row.kind === 'post' || row.kind === 'note') &&
      typeof row.announce === 'boolean';
  }

  async function fetchPosts(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, { method: 'GET', headers: { apikey: publishableKey },
        credentials: 'omit', redirect: 'error', cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('Editorial feed unavailable');
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length > 100 || !rows.every(isPost)) throw new Error('Invalid editorial feed');
      return rows;
    } finally {
      clearTimeout(timeout);
    }
  }

  const pending = new Map();
  function read(url) {
    const key = url.href;
    if (!pending.has(key)) {
      pending.set(key, fetchPosts(url).finally(()=>pending.delete(key)));
    }
    return pending.get(key);
  }
  const readPosts=()=>read(endpoint);
  async function readPost(id){
    if(typeof id!=='string'||!(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(id)))return null;
    const url=new URL(endpoint);
    url.searchParams.set('id','eq.'+id);
    url.searchParams.set('kind','eq.post');
    url.searchParams.set('limit','1');
    const [post]=await read(url);
    return post?.id===id&&post.kind==='post'?post:null;
  }
  window.GKPublicBlogFeed = Object.freeze({readPosts,readPost});
})();
