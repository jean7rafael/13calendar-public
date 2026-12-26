/* ===========================================================
   PROTEÇÃO DOS FORMULÁRIOS DA COMUNIDADE

   O script é compartilhado; a instância e o token são exclusivos
   de cada formulário. O tamanho mínimo do modo flexível é 300 px.
=========================================================== */

let pendingScript;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!pendingScript) {
    pendingScript = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.dataset.communityTurnstile = 'true';
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => {
        script.remove();
        pendingScript = null;
        reject(new Error('Turnstile indisponível'));
      };
      document.head.appendChild(script);
    });
  }
  return pendingScript;
}

// A largura útil já desconta bordas e margens. Trocar o widget só ao
// atravessar o limite evita perder uma validação a cada pequeno ajuste.
export function attachVerification(container, api, options, onToken, onError) {
  let id = null;
  let activeSize;
  let generation = 0;
  let disconnected = false;

  function remove() {
    generation++;
    onToken('');
    if (id !== null) api.remove(id);
    id = null;
  }

  function resize() {
    if (disconnected) return;
    const width = container.getBoundingClientRect().width;
    if (!width) return;
    const size = width < 300 ? 'compact' : 'flexible';
    if (id !== null && size === activeSize) return;
    remove();
    activeSize = size;
    const current = generation;
    const update = (token) => {
      if (current === generation) onToken(token);
    };
    try {
      id = api.render(container, {
        ...options,
        theme: 'auto',
        size,
        callback: update,
        'expired-callback': () => update(''),
        'error-callback': () => update(''),
      });
    } catch {
      onError();
    }
  }

  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  return {
    reset() {
      onToken('');
      if (id !== null) api.reset(id);
    },
    disconnect() {
      disconnected = true;
      observer.disconnect();
      remove();
    },
  };
}

// A página pode fechar enquanto o script está em trânsito. Não montar
// em um elemento abandonado nem alterar a próxima tela nesse caso.
export async function startVerification(container, sitekey, action, token, onError) {
  if (!sitekey || !container) return;
  try {
    const api = await loadTurnstile();
    if (container.isConnected) {
      return attachVerification(
        container,
        api,
        { sitekey, action },
        (value) => {
          token.value = value;
        },
        onError,
      );
    }
  } catch {
    if (container.isConnected) onError();
  }
}
