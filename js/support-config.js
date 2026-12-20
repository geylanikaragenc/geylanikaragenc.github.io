/* Public routing only; vendor API keys stay in Supabase Edge Function secrets. */
(() => {
  const account = window.GKDeviceAuthConfig;
  window.GK_SUPPORT_CONFIG = Object.freeze({
    endpoint: account?.url ? account.url + '/functions/v1/site-assistant' : '',
    anonKey: account?.publishableKey || '',
    aiEnabled: false,
    mailEnabled: false
  });
})();
