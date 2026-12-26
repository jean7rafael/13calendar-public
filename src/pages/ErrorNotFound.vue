<template>
  <!-- Esta mesma tela atende a navegação interna e o 404.html servido pelo Pages. -->
  <main class="not-found">
    <div class="not-found__content">
      <strong aria-hidden="true">404</strong>
      <h1>{{ t('notFound.title') }}</h1>
      <q-btn
        class="app-action app-action--primary"
        unelevated
        no-caps
        to="/"
        :label="t('privacy.back')"
      />
    </div>
  </main>
</template>

<script setup>
import { onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useMeta } from 'quasar';
import { applyPreferredAppLanguage } from 'src/boot/i18n';
import { applyPreferredAppTheme } from 'src/boot/theme';

/* Fora do MainLayout, aplicar as preferências só depois da hidratação. */
const { t } = useI18n({ useScope: 'global' });
useMeta(() => ({
  title: '404 — ' + t('notFound.title'),
  meta: { robots: { name: 'robots', content: 'noindex, follow' } },
}));
onMounted(() => {
  applyPreferredAppLanguage();
  applyPreferredAppTheme();
});
</script>

<style scoped>
/* O número respeita as duas dimensões, mesmo em janelas altas e estreitas. */
.not-found {
  display: grid;
  place-items: center;
  min-height: 100vh;
  min-height: 100dvh;
  padding: 24px;
  color: var(--app-text);
  text-align: center;
}
.not-found__content {
  width: min(100%, 36rem);
  min-width: 0;
  overflow-wrap: anywhere;
}
.not-found strong {
  color: var(--app-accent-purple-text);
  font-size: min(30vw, 24vh, 12rem);
  line-height: 1;
}
.not-found h1 {
  margin: 12px 0 24px;
  font-size: clamp(22px, 4vw, 36px);
  line-height: 1.25;
}
.not-found .app-action {
  max-width: 100%;
}
</style>
