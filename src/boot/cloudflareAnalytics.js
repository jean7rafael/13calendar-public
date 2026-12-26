import { defineBoot } from '#q-app';

/* ===========================================================
   COLETA PRIVADA E OPCIONAL DA CLOUDFLARE

   O token público do site só é inserido quando configurado na
   compilação. Credenciais da API nunca chegam ao navegador.
=========================================================== */

export default defineBoot(() => {
  const token = String(import.meta.env.VITE_CLOUDFLARE_WEB_ANALYTICS_TOKEN || '').trim();
  const currentPath = window.location.pathname.replace(/\/+$/, '');

  /* Não inicializar a coleta no widget nem em entradas privadas. O link
     para retirar um perfil pode conter o código individual na consulta. */
  if (
    !token ||
    currentPath.endsWith('/widget') ||
    /\/community-(admin|remove)$/.test(currentPath) ||
    document.querySelector('script[data-cf-beacon]')
  ) {
    return;
  }

  const script = document.createElement('script');
  script.type = 'module';
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset.cfBeacon = JSON.stringify({ token });
  document.body.append(script);
});
