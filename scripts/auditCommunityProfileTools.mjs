import assert from 'node:assert/strict';
import {
  areEqualSecrets,
  createSocialProfileUrl,
  normalizeDeletionCode,
  readOpenGraphImage,
} from '../cloudflare/community-registration-worker/src/index.js';
import { readFile } from 'node:fs/promises';
import { communityFeedbackTranslations } from '../src/i18n/communityFeedbackTranslations.js';
import { attachVerification } from '../src/utils/communityTurnstile.js';

/* ===========================================================
   AUDITORIA DOS LINKS PRIVADOS E DA FOTO COMUNITÁRIA

   Garante que links completos, códigos isolados e metadados públicos
   continuem compatíveis com o formulário e com o Worker.
=========================================================== */

const id = 'a4775c9f-fdb9-4384-9304-67a6bddc5462';
const secret = 'abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
const code = `${id}.${secret}`;
const workerSource = await readFile(
  new URL('../cloudflare/community-registration-worker/src/index.js', import.meta.url),
  'utf8',
);
const adminPageSource = await readFile(
  new URL('../src/pages/CommunityAdminPage.vue', import.meta.url),
  'utf8',
);
const communityPageSource = await readFile(
  new URL('../src/pages/CommunityPage.vue', import.meta.url),
  'utf8',
);

assert.equal(normalizeDeletionCode(code), code);
assert.equal(
  normalizeDeletionCode(`https://13calendar.pages.dev/#/community-remove?code=${code}`),
  code,
);
assert.equal(
  normalizeDeletionCode(`https://example.test/community-remove?code=${encodeURIComponent(code)}`),
  code,
);

assert.equal(
  createSocialProfileUrl('instagram', '@jean7rafael'),
  'https://www.instagram.com/jean7rafael/',
);
assert.equal(
  createSocialProfileUrl('facebook', 'https://m.facebook.com/example'),
  'https://m.facebook.com/example',
);
assert.equal(createSocialProfileUrl('other', 'https://example.com/profile'), '');

const imageUrl = 'https://cdn.example.test/avatar.jpg?width=100&height=100';
assert.equal(
  readOpenGraphImage(`<meta content="${imageUrl.replaceAll('&', '&amp;')}" property="og:image">`),
  imageUrl,
);

assert.equal(await areEqualSecrets('same-secret', 'same-secret'), true);
assert.equal(await areEqualSecrets('same-secret', 'different-secret'), false);

assert.match(
  workerSource,
  /ORDER BY registration\.created_at ASC, registration\.id ASC/,
  'A vitrine pública deve preservar a ordem histórica, com os primeiros participantes no início.',
);
assert.match(communityPageSource, /<CommunityRegistration\s*\/>[\s\S]*community-members/);
assert.match(communityPageSource, /community-member__vote-icon/);
assert.match(communityPageSource, /community-anonymous__list/);
assert.equal(Object.keys(communityFeedbackTranslations).length, 12);
assert.match(
  workerSource,
  /puppeteer\.launch\(env\.BROWSER\)/,
  'A captura automática deve abrir o perfil público com o navegador quando os metadados falharem.',
);
assert.match(
  workerSource,
  /CASE WHEN status = 'pending' THEN created_at END DESC/,
  'A moderação deve mostrar os cadastros mais recentes primeiro.',
);
assert.match(
  workerSource,
  /avatar_profile_restricted/,
  'A captura deve diferenciar perfil restrito de uma falha desconhecida.',
);
assert.match(
  workerSource,
  /avatar_browser_busy/,
  'A captura deve diferenciar limite temporário do navegador.',
);
assert.match(
  adminPageSource,
  /readAvatarCaptureErrorMessage/,
  'A moderação deve converter os códigos da captura em mensagens acionáveis.',
);
assert.match(
  adminPageSource,
  /messageScope === 'management'/,
  'O retorno das ações de gerenciamento deve permanecer dentro do popup correspondente.',
);
assert.match(
  adminPageSource,
  /showMessage\(t\('community\.adminPhotoCaptured'\), false, 'management'\)/,
  'A captura de foto concluída não pode voltar a exibir sua confirmação atrás do popup.',
);

/* ===========================================================
   LARGURA ÚTIL E CICLO DE VIDA DA VERIFICAÇÃO

   Simulação local, sem chaves ou pedidos à API. Um retorno tardio
   não pode revalidar outro tamanho de widget ou uma tela já fechada.
=========================================================== */

const originalObserver = globalThis.ResizeObserver;
let resize;
let observed;
globalThis.ResizeObserver = class {
  constructor(callback) { resize = callback; }
  observe(container) { observed = container; }
  disconnect() { observed = null; }
};
try {
  for (const action of ['community_registration', 'community_deletion']) {
    let width = 0;
    let token;
    const container = { getBoundingClientRect: () => ({ width }) };
    const widgets = [];
    const removed = [];
    const resets = [];
    const api = {
      render: (el, config) => {
        assert.equal(el, container);
        assert.equal(config.action, action);
        return widgets.push(config) - 1;
      },
      remove: (id) => removed.push(id),
      reset: (id) => resets.push(id),
    };
    const verification = attachVerification(
      container, api, { action }, (value) => { token = value; }, () => assert.fail(action),
    );
    assert.equal(observed, container);
    assert.equal(widgets.length, 0);
    width = 248;
    resize();
    assert.equal(widgets[0].size, 'compact');
    widgets[0].callback('a');
    width = 299;
    resize();
    assert.equal(token, 'a');
    width = 300;
    resize();
    assert.equal(widgets[1].size, 'flexible');
    widgets[0].callback('antigo');
    assert.equal(token, '');
    widgets[1].callback('b');
    widgets[1]['expired-callback']();
    assert.equal(token, '');
    widgets[1].callback('c');
    verification.reset();
    assert.equal(token, '');
    assert.deepEqual(resets, [1]);
    width = 248;
    resize();
    assert.equal(widgets[2].size, 'compact');
    verification.disconnect();
    widgets[2].callback('tardio');
    resize();
    assert.equal(widgets.length, 3);
    assert.equal(observed, null);
    assert.equal(token, '');
    assert.deepEqual(removed, [0, 1, 2]);
  }
} finally {
  if (originalObserver) globalThis.ResizeObserver = originalObserver;
  else delete globalThis.ResizeObserver;
}

console.log('Fluxo comunitário auditado: links, códigos, fotos públicas, segredos e verificação responsiva.');
