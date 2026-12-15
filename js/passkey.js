/* Blog girişi: parmak izi (passkey) ya da şifre, Supabase. Sunucu tarafı: Supabase Edge Function "blog-auth".
   Yazma ve silme yalnızca parmak izi ya da şifreyle açılan oturumla yapılabilir. Okuma herkese açık.
   Şifre sunucuda yalnızca PBKDF2 özeti olarak saklanır; 15 dakikada 8 yanlış denemeden sonra şifreli giriş kilitlenir. */
var PasskeyBlog = (function () {
  var BASE = 'https://mixgxpbhrvtqsrhiyivx.supabase.co';
  var FN = BASE + '/functions/v1/blog-auth';
  var KEY = 'sb_publishable_mDFmkQprafEOSj-99V3A4g_VzNq8HuE';
  var SESSION = 'gk_blog_session';

  function err(code) { var e = new Error(code); e.code = code; return e; }
  function b64u(buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    var s = String(str).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }
  function call(action, body) {
    var payload = Object.assign({ action: action, token: session.get() || undefined }, body || {});
    return fetch(FN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
      .catch(function () { throw err('network'); })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (!r.ok) throw err(j.error || 'http');
          return j;
        });
      });
  }
  var session = {
    get: function () { try { return localStorage.getItem(SESSION); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(SESSION, v); } catch (e) { /* yok */ } },
    clear: function () { try { localStorage.removeItem(SESSION); } catch (e) { /* yok */ } }
  };
  function supported() { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); }

  function register(label) {
    if (!supported()) return Promise.reject(err('unsupported'));
    return call('reg-options').then(function (r) {
      var o = r.options;
      var pub = {
        challenge: unb64u(o.challenge),
        rp: o.rp,
        user: { id: unb64u(o.user.id), name: o.user.name, displayName: o.user.displayName },
        pubKeyCredParams: o.pubKeyCredParams,
        timeout: o.timeout,
        attestation: o.attestation || 'none',
        authenticatorSelection: o.authenticatorSelection,
        excludeCredentials: (o.excludeCredentials || []).map(function (c) { return { id: unb64u(c.id), type: 'public-key', transports: c.transports }; })
      };
      return navigator.credentials.create({ publicKey: pub }).catch(function () { throw err('cancel'); }).then(function (cred) {
        if (!cred) throw err('cancel');
        var res = cred.response;
        var response = {
          id: cred.id, rawId: b64u(cred.rawId), type: cred.type,
          clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
          authenticatorAttachment: cred.authenticatorAttachment || undefined,
          response: {
            clientDataJSON: b64u(res.clientDataJSON),
            attestationObject: b64u(res.attestationObject),
            transports: res.getTransports ? res.getTransports() : []
          }
        };
        return call('reg-verify', { challengeId: r.challengeId, response: response, label: label || null });
      });
    }).then(function (j) { if (j.token) session.set(j.token); return j; });
  }

  function login() {
    if (!supported()) return Promise.reject(err('unsupported'));
    return call('login-options').then(function (r) {
      var o = r.options;
      var pub = {
        challenge: unb64u(o.challenge),
        rpId: o.rpId,
        timeout: o.timeout,
        userVerification: o.userVerification,
        allowCredentials: (o.allowCredentials || []).map(function (c) { return { id: unb64u(c.id), type: 'public-key', transports: c.transports }; })
      };
      return navigator.credentials.get({ publicKey: pub }).catch(function () { throw err('cancel'); }).then(function (cred) {
        if (!cred) throw err('cancel');
        var res = cred.response;
        var response = {
          id: cred.id, rawId: b64u(cred.rawId), type: cred.type,
          clientExtensionResults: cred.getClientExtensionResults ? cred.getClientExtensionResults() : {},
          authenticatorAttachment: cred.authenticatorAttachment || undefined,
          response: {
            clientDataJSON: b64u(res.clientDataJSON),
            authenticatorData: b64u(res.authenticatorData),
            signature: b64u(res.signature),
            userHandle: res.userHandle ? b64u(res.userHandle) : undefined
          }
        };
        return call('login-verify', { challengeId: r.challengeId, response: response });
      });
    }).then(function (j) { if (j.token) session.set(j.token); return j; });
  }

  function pwLogin(password) {
    return call('pw-login', { password: String(password || '') }).then(function (j) { if (j.token) session.set(j.token); return j; });
  }
  function setPassword(password) {
    return call('set-password', { password: String(password || '') }).then(function (j) { if (j.token) session.set(j.token); return j; });
  }
  function status() { return call('status'); }
  function create(text, kind, announce) { return call('create', { text: text, kind: kind, announce: !!announce }).then(function (j) { return j.post; }); }
  function remove(id) { return call('delete', { id: id }); }
  function logout() { var p = call('logout').catch(function () {}); session.clear(); return p; }
  function readPosts() {
    return fetch(BASE + '/rest/v1/blog_posts?select=id,date,text,kind,announce&order=date.desc', { headers: { apikey: KEY }, cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw err('http'); return r.json(); });
  }

  return { supported: supported, register: register, login: login, pwLogin: pwLogin, setPassword: setPassword, status: status, create: create, remove: remove, logout: logout, readPosts: readPosts, session: session };
})();
