/* Terminalden paylaşım: yazıları GitHub deposundaki data/posts.json dosyasına yazar.
   Erişim anahtarı yalnızca bu tarayıcıda durur ve yalnızca api.github.com'a gönderilir. */
var GHWriter = (function () {
  var CFG = { owner: 'geylanikaragenc', repo: 'geylanikaragenc.github.io', path: 'data/posts.json', branch: 'main' };
  var API = 'https://api.github.com';

  function GHError(code, msg) { var e = new Error(msg || code); e.code = code; return e; }

  function req(token, method, url, body) {
    return fetch(API + url, {
      method: method,
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': 'Bearer ' + token,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).catch(function () { throw GHError('network'); }).then(function (r) {
      if (r.status === 401) throw GHError('auth');
      if (r.status === 403) throw GHError('forbidden');
      return r;
    });
  }

  function contentsUrl() {
    return '/repos/' + CFG.owner + '/' + CFG.repo + '/contents/' + CFG.path;
  }

  function verifyToken(token) {
    if (!/^[A-Za-z0-9_]{20,255}$/.test(token || '')) return Promise.reject(GHError('format'));
    return req(token, 'GET', '/repos/' + CFG.owner + '/' + CFG.repo).then(function (r) {
      if (r.status === 404) throw GHError('norepo');
      if (!r.ok) throw GHError('http');
      return r.json();
    }).then(function (j) {
      if (!j.permissions || !j.permissions.push) throw GHError('readonly');
      return true;
    });
  }

  function readPosts(token) {
    return req(token, 'GET', contentsUrl() + '?ref=' + CFG.branch).then(function (r) {
      if (r.status === 404) return { sha: null, posts: [] };
      if (!r.ok) throw GHError('http');
      return r.json().then(function (j) {
        var posts = [];
        try { posts = BlogStore.normalizePosts(JSON.parse(BlogStore.b64DecodeUtf8(j.content || ''))); } catch (e) { posts = []; }
        return { sha: j.sha, posts: posts };
      });
    });
  }

  function writePosts(token, posts, sha, message) {
    var body = { message: message, content: BlogStore.b64EncodeUtf8(JSON.stringify(posts, null, 2) + '\n'), branch: CFG.branch };
    if (sha) body.sha = sha;
    return req(token, 'PUT', contentsUrl(), body).then(function (r) {
      if (r.status === 409 || r.status === 422) throw GHError('conflict');
      if (!r.ok) throw GHError('http');
      return r.json();
    });
  }

  /* change(posts) → yeni liste. Başka bir cihazdan aynı anda yazılmışsa bir kez yeniden dener. */
  function update(token, change, message) {
    var attempt = function (left) {
      return readPosts(token).then(function (cur) {
        var next = change(cur.posts);
        return writePosts(token, next, cur.sha, message).then(function () { return next; });
      }).catch(function (e) {
        if (e.code === 'conflict' && left > 0) return attempt(left - 1);
        throw e;
      });
    };
    return attempt(1);
  }

  function publish(token, post) {
    return update(token, function (list) { return BlogStore.addPost(list, post); },
      (post.kind === 'note' ? 'Duyuru: ' : 'Blog: ') + BlogStore.firstLine(post.text, 60));
  }
  function remove(token, id) {
    return update(token, function (list) { return BlogStore.removePost(list, id); }, 'Blog: yazı silindi (' + id + ')');
  }

  return { CFG: CFG, verifyToken: verifyToken, readPosts: readPosts, publish: publish, remove: remove };
})();
if (typeof module !== 'undefined') module.exports = GHWriter;
