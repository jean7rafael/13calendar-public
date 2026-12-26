import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

/* ===========================================================
   AUDITORIA DOS PADRÕES REUTILIZÁVEIS DA INTERFACE

   Esta verificação transforma decisões visuais e de formulário
   em regras do build. Assim uma nova tela não pode reintroduzir
   avatares quadrados nem validação vermelha depois do sucesso.
=========================================================== */

const root = process.cwd();
const sourceDirectory = path.join(root, 'src');
const vueFiles = collectFiles(sourceDirectory, (filePath) => filePath.endsWith('.vue'));
const failures = [];
const buttonVariants = ['app-action--primary', 'app-action--secondary', 'app-action--tertiary'];

for (const filePath of vueFiles) {
  const relativePath = path.relative(root, filePath);
  const source = fs.readFileSync(filePath, 'utf8');
  const inputTags = source.match(/<q-input\b[\s\S]*?>/g) || [];
  const buttonTags = source.match(/<q-btn\b[\s\S]*?>/g) || [];
  const styleBlocks = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(
    (match) => match[1],
  );

  for (const inputTag of inputTags) {
    if (/\btype=["']date["']/.test(inputTag)) {
      failures.push(`${relativePath}: use AppDateInput em vez do seletor nativo type=date.`);
    }

    if (/:rules=/.test(inputTag) && !/\blazy-rules\b/.test(inputTag)) {
      failures.push(`${relativePath}: todo q-input com regras deve usar lazy-rules.`);
    }
  }

  for (const buttonTag of buttonTags) {
    const hasTextLabel = /(?:^|\s):?label=/.test(buttonTag);
    const isIconOnly = /\bround\b/.test(buttonTag);
    const isCalendarSelector = /\b(?:selector-option|calendar-today-button)\b/.test(buttonTag);
    if (!hasTextLabel || isIconOnly || isCalendarSelector) continue;

    if (!/\bapp-action\b/.test(buttonTag)) {
      failures.push(`${relativePath}: todo botão textual deve usar a classe app-action.`);
      continue;
    }

    const appliedVariants = buttonVariants.filter((variant) => buttonTag.includes(variant));
    if (appliedVariants.length !== 1) {
      failures.push(
        `${relativePath}: todo botão textual deve usar exatamente um dos três modelos compartilhados.`,
      );
    }
  }

  /* O tamanho dos botões textuais pertence ao contrato global. Esta leitura
     dos estilos locais impede tanto uma altura fixa em `app-action` quanto uma
     regra genérica de `q-btn` que volte a vencer o contrato por especificidade. */
  for (const styleBlock of styleBlocks) {
    for (const ruleMatch of styleBlock.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = ruleMatch[1].trim();
      const declarations = ruleMatch[2];
      const fixesButtonHeight = /(?:^|;)\s*(?:min-|max-)?(?:height|block-size)\s*:/m.test(
        declarations,
      );

      if (!fixesButtonHeight) continue;

      if (selector.includes('.app-action') && !selector.includes(':not(.app-action)')) {
        failures.push(
          `${relativePath}: a altura de app-action pertence ao contrato global; use --app-action-min-height somente quando precisar de um mínimo maior.`,
        );
      }

      if (selector.includes('.q-btn') && !selector.includes(':not(.app-action)')) {
        failures.push(
          `${relativePath}: regra local de altura para q-btn deve excluir explicitamente .app-action.`,
        );
      }
    }
  }

  if (/app-primary-action/.test(source)) {
    failures.push(`${relativePath}: a classe antiga app-primary-action não pode reaparecer.`);
  }

  if (/community-(?:member|admin)-avatar/.test(source)) {
    failures.push(`${relativePath}: use AppProfileAvatar em vez de criar outro avatar.`);
  }

  if (filePath !== path.join(sourceDirectory, 'composables', 'useSuccessfulFormReset.js')) {
    if (/\.resetValidation\s*\(/.test(source)) {
      failures.push(
        `${relativePath}: use useSuccessfulFormReset em vez de limpar validações diretamente.`,
      );
    }
  }
}

const communityPage = fs.readFileSync(
  path.join(sourceDirectory, 'pages', 'CommunityPage.vue'),
  'utf8',
);
const adminPage = fs.readFileSync(
  path.join(sourceDirectory, 'pages', 'CommunityAdminPage.vue'),
  'utf8',
);
const appStyles = fs.readFileSync(path.join(sourceDirectory, 'css', 'app.scss'), 'utf8');
const buttonLayout = fs.readFileSync(path.join(sourceDirectory, 'boot', 'buttonLayout.js'), 'utf8');
const agentsPath = path.join(root, 'AGENTS.md');
const isPublicRelease = process.env.GITHUB_REPOSITORY === 'jean7rafael/13calendar-public';
const agents = fs.existsSync(agentsPath)
  ? fs.readFileSync(agentsPath, 'utf8')
  : isPublicRelease
    ? ''
    : fs.readFileSync(agentsPath, 'utf8');
const footer = fs.readFileSync(path.join(sourceDirectory, 'components', 'AppFooter.vue'), 'utf8');
const calendarContext = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'CalendarContextSection.vue'),
  'utf8',
);
const layout = fs.readFileSync(path.join(sourceDirectory, 'layouts', 'MainLayout.vue'), 'utf8');
const calendarTools = fs.readFileSync(
  path.join(sourceDirectory, 'utils', 'calendarTools.js'),
  'utf8',
);
const comparisonDateTitle = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppComparisonDateTitle.vue'),
  'utf8',
);
const noticePanel = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppNoticePanel.vue'),
  'utf8',
);
const pageHero = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppPageHero.vue'),
  'utf8',
);
const resourcesSection = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationResourcesSection.vue'),
  'utf8',
);
const widgetPage = fs.readFileSync(path.join(sourceDirectory, 'pages', 'WidgetPage.vue'), 'utf8');
const shareCard = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsShareCard.vue'),
  'utf8',
);
const birthdayCard = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsBirthdayCard.vue'),
  'utf8',
);
const educationPage = fs.readFileSync(
  path.join(sourceDirectory, 'pages', 'EducationPage.vue'),
  'utf8',
);
const dateConverter = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationDateConverter.vue'),
  'utf8',
);
const localFavorites = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsLocalFavorites.vue'),
  'utf8',
);
const moonSection = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationMoonSection.vue'),
  'utf8',
);
const astronomyLayers = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsAstronomyLayers.vue'),
  'utf8',
);
const productNavigation = fs.readFileSync(
  path.join(sourceDirectory, 'i18n', 'productNavigation.js'),
  'utf8',
);
const colorPaletteDocument = fs.readFileSync(
  path.join(root, 'docs', 'UI_COLOR_PALETTE.md'),
  'utf8',
);
const cardSystemDocument = fs.readFileSync(
  path.join(root, 'docs', 'UI_CARD_SYSTEM.md'),
  'utf8',
);
const educationContentCard = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationContentCard.vue'),
  'utf8',
);
const educationClosingNotice = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationClosingNotice.vue'),
  'utf8',
);
const educationImplementation = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationImplementationSection.vue'),
  'utf8',
);
const educationYearBoundary = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationYearBoundarySection.vue'),
  'utf8',
);
const educationFiscalAcademic = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationFiscalAcademicSection.vue'),
  'utf8',
);
const appDateInput = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppDateInput.vue'),
  'utf8',
);
const appInternationalFixedDateInput = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppInternationalFixedDateInput.vue'),
  'utf8',
);
const appYearInput = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'AppYearInput.vue'),
  'utf8',
);
const annualPlanner = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsAnnualPlanner.vue'),
  'utf8',
);
const annualPlannerPrint = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsAnnualPlannerPrint.vue'),
  'utf8',
);
const plannerPdf = fs.readFileSync(path.join(sourceDirectory, 'utils', 'plannerPdf.js'), 'utf8');
const editorialCards = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsEditorialCards.vue'),
  'utf8',
);
const attributionDialog = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationAttributionDialog.vue'),
  'utf8',
);
const feedback = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'EducationFeedback.vue'),
  'utf8',
);
const pwaCard = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'ToolsPwaCard.vue'),
  'utf8',
);
const toolsPage = fs.readFileSync(path.join(sourceDirectory, 'pages', 'ToolsPage.vue'), 'utf8');
const removalPage = fs.readFileSync(
  path.join(sourceDirectory, 'pages', 'CommunityRemovalPage.vue'),
  'utf8',
);
const calendar12 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Calendario12Meses.vue'),
  'utf8',
);
const calendar13 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Calendario13Meses.vue'),
  'utf8',
);
const holidays12 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Feriados12Calendario.vue'),
  'utf8',
);
const holidays13 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Feriados13Calendario.vue'),
  'utf8',
);
const moonPhases12 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Fases12Lua.vue'),
  'utf8',
);
const moonPhases13 = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'Fases13Lua.vue'),
  'utf8',
);

if (!communityPage.includes('<AppProfileAvatar')) {
  failures.push('CommunityPage.vue: a vitrine deve usar AppProfileAvatar.');
}

if (!adminPage.includes('<AppProfileAvatar')) {
  failures.push('CommunityAdminPage.vue: a moderação deve usar AppProfileAvatar.');
}

if (
  !adminPage.includes('community-management-dialog__photo-primary app-action-group') ||
  !adminPage.includes('community-management-dialog__photo-secondary app-action-group') ||
  !adminPage.includes('community-management-dialog__ownership-actions app-action-group') ||
  !adminPage.includes('--app-action-min-width: calc((100% - 10px) / 2)') ||
  !adminPage.includes('overflow-x: clip')
) {
  failures.push(
    'CommunityAdminPage.vue: o diálogo deve manter captura em largura total, pares simétricos e nenhuma rolagem horizontal.',
  );
}

for (const variant of buttonVariants) {
  if (!appStyles.includes(`.${variant}`)) {
    failures.push(`src/css/app.scss: falta o modelo compartilhado ${variant}.`);
  }
}

if (
  !appStyles.includes('.app-action-group') ||
  !appStyles.includes('--app-action-min-height: 44px') ||
  !appStyles.includes('--app-action-min-width: 200px') ||
  !appStyles.includes('--app-action-content-width: 0px') ||
  !appStyles.includes('flex-wrap: wrap') ||
  !appStyles.includes('var(--app-action-content-width)') ||
  !appStyles.includes('height: auto !important;') ||
  !appStyles.includes('.app-action .q-btn__content') ||
  !appStyles.includes('column-gap: 12px') ||
  !appStyles.includes('.q-icon:is(.on-left, .on-right)') ||
  !appStyles.includes('@media (max-width: 430px)') ||
  !appStyles.includes('overflow-wrap: break-word')
) {
  failures.push(
    'src/css/app.scss: o contrato universal deve priorizar uma linha, reorganizar o grupo e igualar alturas quando a quebra móvel for inevitável.',
  );
}

if (
  !buttonLayout.includes("querySelectorAll('.app-action-group')") ||
  !buttonLayout.includes("querySelector('.q-btn__content')") ||
  !buttonLayout.includes("setProperty('--app-action-content-width'") ||
  !buttonLayout.includes('ACTION_WIDTH_SAFETY_PX = 8') ||
  !buttonLayout.includes('getIntrinsicContentWidth') ||
  !buttonLayout.includes('childrenWidth + gap') ||
  !buttonLayout.includes("closest('.app-action-group')") ||
  !buttonLayout.includes('MutationObserver') ||
  !buttonLayout.includes('document.fonts?.ready') ||
  !buttonLayout.includes("document.fonts?.addEventListener('loadingdone'")
) {
  failures.push(
    'src/boot/buttonLayout.js: a maior tradução deve definir a largura do grupo antes da interação.',
  );
}

/* Cards de conteúdo e avisos finais têm contratos deliberadamente separados.
   A auditoria impede que uma altura local volte a recortar traduções estreitas. */
if (
  !educationContentCard.includes('container: education-content-card / inline-size') ||
  !educationContentCard.includes('min-height: var(--content-card-min-height, 0px)') ||
  !educationContentCard.includes('height: auto !important;') ||
  !educationContentCard.includes('max-height: none;') ||
  !educationContentCard.includes('overflow: visible;') ||
  !educationContentCard.includes('@container education-content-card (max-width: 330px)') ||
  !educationContentCard.includes("['purple', 'green', 'pink', 'amber']")
) {
  failures.push(
    'EducationContentCard.vue: o card deve medir a própria largura, crescer com o conteúdo e preservar os quatro tons oficiais.',
  );
}

if (
  !appStyles.includes('.education-content-card-grid') ||
  !appStyles.includes('grid-auto-rows: max-content')
) {
  failures.push(
    'src/css/app.scss: grades de cards educacionais não podem comprimir uma linha abaixo do conteúdo.',
  );
}

for (const [sectionName, source] of [
  ['EducationImplementationSection.vue', educationImplementation],
  ['EducationYearBoundarySection.vue', educationYearBoundary],
  ['EducationFiscalAcademicSection.vue', educationFiscalAcademic],
]) {
  if (!source.includes('<EducationContentCard') || !source.includes('education-content-card-grid')) {
    failures.push(`${sectionName}: os cards coloridos devem usar o contrato compartilhado.`);
  }
}

if (
  !educationClosingNotice.includes('height: auto;') ||
  !educationClosingNotice.includes('max-height: none;') ||
  educationClosingNotice.includes('education-content-card-grid') ||
  educationClosingNotice.includes('<EducationContentCard')
) {
  failures.push(
    'EducationClosingNotice.vue: o aviso final deve manter altura natural e geometria independente dos cards de conteúdo.',
  );
}

if (
  !cardSystemDocument.includes('EducationContentCard') ||
  !cardSystemDocument.includes('EducationClosingNotice') ||
  !cardSystemDocument.includes('education-content-card-grid') ||
  !cardSystemDocument.includes('max-content')
) {
  failures.push('docs/UI_CARD_SYSTEM.md: os dois contratos de card precisam permanecer documentados.');
}

if (
  !appStyles.includes('.app-no-double-tap') ||
  !appStyles.includes('touch-action: manipulation')
) {
  failures.push(
    'src/css/app.scss: as navegações laterais devem impedir somente o zoom por toque duplo.',
  );
}

for (const [surfaceName, source] of [
  ['EducationPage.vue', educationPage],
  ['ToolsEditorialCards.vue', editorialCards],
  ['Calendario12Meses.vue', calendar12],
  ['Calendario13Meses.vue', calendar13],
  ['Feriados12Calendario.vue', holidays12],
  ['Feriados13Calendario.vue', holidays13],
  ['Fases12Lua.vue', moonPhases12],
  ['Fases13Lua.vue', moonPhases13],
  ['AppDateInput.vue', appDateInput],
  ['AppInternationalFixedDateInput.vue', appInternationalFixedDateInput],
  ['AppYearInput.vue', appYearInput],
]) {
  if (!source.includes('app-no-double-tap')) {
    failures.push(`${surfaceName}: a navegação lateral deve usar a proteção móvel compartilhada.`);
  }
}

for (const [surfaceName, source, requiredFragment] of [
  ['ToolsPage.vue', toolsPage, 'tools-hero__actions app-action-group'],
  ['EducationPage.vue', educationPage, 'education-hero__actions app-action-group'],
  ['ToolsShareCard.vue', shareCard, 'share-tool__actions app-action-group'],
  ['ToolsBirthdayCard.vue', birthdayCard, '<div class="app-action-group">'],
  ['ToolsAnnualPlanner.vue', annualPlanner, 'annual-planner-ics-dialog__actions app-action-group'],
  [
    'EducationResourcesSection.vue',
    resourcesSection,
    'education-resources__searches app-action-group',
  ],
  ['EducationFeedback.vue', feedback, 'education-feedback__share app-action-group'],
  ['EducationAttributionDialog.vue', attributionDialog, 'class="app-action-group"'],
  ['ToolsPwaCard.vue', pwaCard, 'class="app-action-group"'],
  ['CommunityRemovalPage.vue', removalPage, 'community-removal-actions app-action-group'],
]) {
  if (!source.includes(requiredFragment)) {
    failures.push(`${surfaceName}: ações vizinhas devem usar o grupo compartilhado.`);
  }
}

// A escolha do tamanho é única para os dois formulários. A auditoria
// comunitária também simula redimensionamentos, expiração e descarte.
const registrationForm = fs.readFileSync(
  path.join(sourceDirectory, 'components', 'CommunityRegistration.vue'),
  'utf8',
);
if (
  ![registrationForm, removalPage].every(
    (form) => form.includes('await startVerification(') && form.includes('verification?.disconnect()'),
  ) ||
  !removalPage.includes('community-removal-verification') ||
  removalPage.indexOf('community-removal-verification') >
    removalPage.indexOf('community-removal-actions app-action-group')
) {
  failures.push(
    'CommunityRemovalPage.vue: o Turnstile responsivo deve permanecer independente dos botões.',
  );
}

if (
  !editorialCards.includes('maximumGestureSteps') ||
  !editorialCards.includes('physicalIndex.value += step') ||
  !editorialCards.includes('rapidMovement.value') ||
  !editorialCards.includes('loopCopies = 7')
) {
  failures.push(
    'ToolsEditorialCards.vue: o carrossel deve aceitar deslocamentos múltiplos e cliques contínuos.',
  );
}

if (
  annualPlanner.includes('calendar_add_on') ||
  !annualPlanner.includes('event_available') ||
  !annualPlanner.includes('align="center"') ||
  !annualPlanner.includes('--app-action-group-max: 520px') ||
  !annualPlanner.includes('annual-planner__agenda-button') ||
  !annualPlanner.includes('aria-disabled="true"') ||
  !annualPlanner.includes('<q-tooltip v-model="agendaTooltipOpen">')
) {
  failures.push(
    'ToolsAnnualPlanner.vue: o diálogo ICS e o acesso futuro à Agenda devem preservar seus contratos.',
  );
}

if (
  !annualPlannerPrint.includes('const notePages = computed') ||
  !annualPlannerPrint.includes('Array.from({ length: 7 }') ||
  !annualPlannerPrint.includes("key: 'special-days'") ||
  !annualPlannerPrint.includes('height: 297mm') ||
  !annualPlannerPrint.includes('grid-template-rows: auto repeat(6, minmax(0, 1fr))') ||
  !annualPlannerPrint.includes('v-for="line in 6"') ||
  !annualPlannerPrint.includes('class="planner-print__companion-date"') ||
  !annualPlannerPrint.includes("'planner-print--export': exporting") ||
  !annualPlannerPrint.includes('getPageElements') ||
  !plannerPdf.includes('ANNUAL_PLANNER_PAGE_COUNT = 40') ||
  !plannerPdf.includes('pageElements.length !== ANNUAL_PLANNER_PAGE_COUNT') ||
  annualPlanner.includes('window.print()') ||
  appStyles.includes('printing-annual-planner')
) {
  failures.push(
    'Planejador PDF: o download deve preservar 40 folhas A4, sete páginas de notas e paginação independente do navegador.',
  );
}

if (
  !moonSection.includes("t('education.converter.fixedDate')") ||
  !moonSection.includes("t('education.converter.gregorianDate')") ||
  !moonSection.includes('education-moon__position-dates')
) {
  failures.push(
    'EducationMoonSection.vue: cada ocorrência lunar deve identificar explicitamente as datas IFC e gregoriana.',
  );
}

if (
  !resourcesSection.includes('right: 18px') ||
  resourcesSection.includes('inset-inline-end: 18px') ||
  !resourcesSection.includes("[dir='rtl'] .education-resources__meta")
) {
  failures.push(
    'EducationResourcesSection.vue: a marca da fonte deve permanecer no canto físico direito sem cobrir o texto RTL.',
  );
}

if (
  !layout.includes('holidayCountryCoachmarkOpen') ||
  !layout.includes("t('holidaySettings.countryMenuHint')") ||
  !layout.includes('<q-tooltip') ||
  !layout.includes('no-parent-event') ||
  layout.includes('holidayCountryDialogOpen')
) {
  failures.push(
    'MainLayout.vue: a primeira visita deve orientar pelo menu hambúrguer sem abrir o seletor de país.',
  );
}

const publicPageNames = [
  'IndexPage.vue',
  'CommunityPage.vue',
  'PrivacyPage.vue',
  'EducationPage.vue',
  'ToolsPage.vue',
  'MoonPage.vue',
  'NewsPage.vue',
];

for (const pageName of publicPageNames) {
  const pageSource = fs.readFileSync(path.join(sourceDirectory, 'pages', pageName), 'utf8');
  if (/<AppFooter|show-context/.test(pageSource)) {
    failures.push(`${pageName}: o rodapé pertence ao layout global, não à página.`);
  }
}

const indexPage = fs.readFileSync(path.join(sourceDirectory, 'pages', 'IndexPage.vue'), 'utf8');
if (!indexPage.includes('<CalendarContextSection')) {
  failures.push('IndexPage.vue: o contexto dos dados deve permanecer na página dos calendários.');
}

for (const pageName of publicPageNames.filter(
  (name) => !['IndexPage.vue', 'MoonPage.vue'].includes(name),
)) {
  const pageSource = fs.readFileSync(path.join(sourceDirectory, 'pages', pageName), 'utf8');
  if (/CalendarContextSection|footer\.(?:title|sourcesTitle|limitationsTitle)/.test(pageSource)) {
    failures.push(`${pageName}: Datas merecem contexto pertence somente aos calendários.`);
  }
}

if (!calendarContext.includes("t('footer.title')") || !calendarContext.includes('sourcesTitle')) {
  failures.push('CalendarContextSection.vue: o contexto dos calendários ficou incompleto.');
}

if (/defineProps|showContext|footer\.(?:title|sourcesTitle|limitationsTitle)/.test(footer)) {
  failures.push('AppFooter.vue: o rodapé público deve ter uma única estrutura.');
}

if (
  !layout.includes('<AppFooter v-if="showsPublicFooter"') ||
  !layout.includes('const publicFooterRoutes = new Set')
) {
  failures.push('MainLayout.vue: o rodapé público deve ser renderizado uma vez pelo layout.');
}

const footerLinks = footer.match(/<(?:a|router-link)\b/g) || [];
if (footerLinks.length !== 4) {
  failures.push('AppFooter.vue: o rodapé deve ter exatamente quatro apontamentos.');
}

for (const requiredFooterFragment of [
  'dataSourcesLink',
  'wikipediaLink',
  'sourceCodeLink',
  'privacy.footerLink',
  'name="database"',
  'name="menu_book"',
  'name="code"',
  'name="shield"',
]) {
  if (!footer.includes(requiredFooterFragment)) {
    failures.push(`AppFooter.vue: falta o apontamento compartilhado ${requiredFooterFragment}.`);
  }
}

if (/name: '(?:home|education|tools|news|community)'/.test(footer)) {
  failures.push('AppFooter.vue: o rodapé não deve apontar para as próprias áreas do produto.');
}

const dataSourcesHref =
  'https://github.com/jean7rafael/13calendar-public/blob/main/docs/releases/README_2.0.md#fontes-de-dados-e-refer%C3%AAncias';
const sourceCodeHref = 'https://github.com/jean7rafael/13calendar-public';

if (!footer.includes(`href="${dataSourcesHref}"`)) {
  failures.push('AppFooter.vue: Fontes de dados deve abrir a seção documental da versão 2.0.');
}

if (!footer.includes(`href="${sourceCodeHref}"`)) {
  failures.push('AppFooter.vue: Código-fonte deve abrir a raiz do repositório.');
}

if (dataSourcesHref === sourceCodeHref) {
  failures.push('AppFooter.vue: Fontes de dados e Código-fonte precisam de destinos distintos.');
}

if (!layout.includes('app-toolbar-button--active') || !layout.includes('side="right"')) {
  failures.push('MainLayout.vue: a navegação precisa de estado ativo e gaveta móvel à direita.');
}

const navigationOrder = ['education', 'tools', 'home', 'moon', 'news', 'community'].map(
  (routeName) => layout.indexOf(`routeName: '${routeName}'`),
);
if (
  navigationOrder.some((position) => position < 0) ||
  navigationOrder.some((position, index) => index > 0 && position <= navigationOrder[index - 1])
) {
  failures.push(
    'MainLayout.vue: a ordem deve ser Aprenda, Ferramentas, Calendários, Lua, Notícias e Comunidade.',
  );
}

if (/news:\s*['"][^'"\n]*(?:projet|project)/iu.test(productNavigation)) {
  failures.push('productNavigation.js: o rótulo da barra deve ser somente Notícias.');
}

for (const [pageName, expectedIcon] of [
  ['IndexPage.vue', 'calendar_month'],
  ['MoonPage.vue', 'brightness_3'],
  ['NewsPage.vue', 'newspaper'],
  ['CommunityPage.vue', 'public'],
]) {
  const pageSource = fs.readFileSync(path.join(sourceDirectory, 'pages', pageName), 'utf8');
  if (!pageSource.includes('<AppPageHero') || !pageSource.includes(`icon="${expectedIcon}"`)) {
    failures.push(`${pageName}: a página deve usar AppPageHero com o ícone ${expectedIcon}.`);
  }
}

if (!pageHero.includes('var(--app-accent-purple)')) {
  failures.push('AppPageHero.vue: a esfera compartilhada deve vir da paleta oficial.');
}

for (const tone of ['purple', 'green', 'amber']) {
  if (!noticePanel.includes(`app-notice-panel--${tone}`)) {
    failures.push(`AppNoticePanel.vue: falta o tom compartilhado ${tone}.`);
  }
}

if (
  !communityPage.includes('<AppNoticePanel') ||
  !communityPage.includes('tone="green"') ||
  !resourcesSection.includes('tone="amber"')
) {
  failures.push(
    'Os avisos de Comunidade e Notícias devem usar AppNoticePanel e a paleta semântica.',
  );
}

for (const family of ['purple', 'green', 'amber']) {
  for (const role of ['strong', 'text', 'border', 'soft']) {
    const token = `--app-accent-${family}-${role}`;
    if (!appStyles.includes(token) || !colorPaletteDocument.includes(token)) {
      failures.push(`Paleta compartilhada: falta documentar ou declarar ${token}.`);
    }
  }

  const baseToken = `--app-accent-${family}`;
  if (!appStyles.includes(baseToken) || !colorPaletteDocument.includes(baseToken)) {
    failures.push(`Paleta compartilhada: falta documentar ou declarar ${baseToken}.`);
  }
}

if (!calendarTools.includes("replace(/-feira$/iu, '')")) {
  failures.push('calendarTools.js: a forma portuguesa destacada deve remover o sufixo -feira.');
}

if (!calendarTools.includes('export function buildDateComparisonPresentation')) {
  failures.push('calendarTools.js: falta a apresentação única para comparações de datas.');
}

if (
  !calendarTools.includes('formatInternationalFixedMonthDay') ||
  !calendarTools.includes('function composeComparisonTitle') ||
  !calendarTools.includes('splitComparisonTitle') ||
  !calendarTools.includes("replace(/\\s/gu, '\\u00a0')")
) {
  failures.push(
    'calendarTools.js: comparações devem compartilhar a ordem mês/dia do idioma e o separador central.',
  );
}

if (
  !comparisonDateTitle.includes('splitComparisonTitle') ||
  !comparisonDateTitle.includes('parts.weekday') ||
  !comparisonDateTitle.includes('parts.date') ||
  !comparisonDateTitle.includes('overflow-wrap: normal') ||
  !comparisonDateTitle.includes('word-break: normal') ||
  !comparisonDateTitle.includes('white-space: nowrap')
) {
  failures.push(
    'AppComparisonDateTitle.vue: cada linha da comparação deve permanecer inteira, sem quebrar palavras.',
  );
}

if (
  !educationPage.includes('todayComparisonFitClasses') ||
  !educationPage.includes('comparisonFitTier') ||
  !educationPage.includes('education-today__calendars--weekday-dense') ||
  !educationPage.includes('@media (max-width: 1239px)')
) {
  failures.push(
    'EducationPage.vue: os calendários devem reduzir juntos e o conjunto precisa se rearranjar antes de qualquer palavra transbordar.',
  );
}

for (const [surfaceName, source] of [
  ['WidgetPage.vue', widgetPage],
  ['ToolsShareCard.vue', shareCard],
  ['ToolsBirthdayCard.vue', birthdayCard],
  ['EducationPage.vue', educationPage],
  ['EducationDateConverter.vue', dateConverter],
]) {
  if (!source.includes('AppComparisonDateTitle')) {
    failures.push(
      `${surfaceName}: comparações diretas devem usar a quebra universal em duas linhas.`,
    );
  }
}

for (const [surfaceName, source] of [
  ['WidgetPage.vue', widgetPage],
  ['ToolsShareCard.vue', shareCard],
  ['ToolsBirthdayCard.vue', birthdayCard],
  ['EducationPage.vue', educationPage],
  ['EducationDateConverter.vue', dateConverter],
  ['ToolsLocalFavorites.vue', localFavorites],
  ['EducationMoonSection.vue', moonSection],
]) {
  if (!source.includes('buildDateComparisonPresentation')) {
    failures.push(`${surfaceName}: comparações visuais devem usar a apresentação compartilhada.`);
  }
}

if (
  !widgetPage.includes('min-height: 2.8em') ||
  !widgetPage.includes('align-items: flex-end') ||
  !widgetPage.includes('justify-items: center') ||
  !widgetPage.includes('white-space: normal') ||
  !widgetPage.includes('comparisonYear')
) {
  failures.push(
    'WidgetPage.vue: rótulos, quebras lógicas e ano devem permanecer alinhados nos dois lados.',
  );
}

if (!astronomyLayers.includes('`${presentation.title} · ${presentation.year}`')) {
  failures.push('ToolsAstronomyLayers.vue: a data IFC deve preservar o ano exibido no evento.');
}

if (
  !astronomyLayers.includes('align-items: stretch') ||
  !astronomyLayers.includes('height: 100%') ||
  !astronomyLayers.includes('height: auto') ||
  !astronomyLayers.includes('grid-template-rows: repeat(7, minmax(0, 1fr))') ||
  !astronomyLayers.includes('grid-template-rows: repeat(6, minmax(0, 1fr))')
) {
  failures.push(
    'ToolsAstronomyLayers.vue: os cards devem igualar a altura, distribuir sete faixas e voltar ao natural empilhados.',
  );
}

for (const [surfaceName, source] of [
  ['EducationDateConverter.vue', dateConverter],
  ['ToolsShareCard.vue', shareCard],
  ['ToolsBirthdayCard.vue', birthdayCard],
  ['ToolsAstronomyLayers.vue', astronomyLayers],
  ['ToolsLocalFavorites.vue', localFavorites],
]) {
  if (!source.includes('<AppDateInput')) {
    failures.push(`${surfaceName}: datas digitáveis devem usar AppDateInput.`);
  }
}

for (const [surfaceName, source] of [
  ['EducationDateConverter.vue', dateConverter],
  ['ToolsBirthdayCard.vue', birthdayCard],
  ['ToolsAstronomyLayers.vue', astronomyLayers],
  ['ToolsAnnualPlanner.vue', annualPlanner],
  ['EducationMoonSection.vue', moonSection],
]) {
  if (!source.includes('<AppYearInput')) {
    failures.push(`${surfaceName}: anos isolados devem usar AppYearInput.`);
  }
}

if (!birthdayCard.includes('month-day-only')) {
  failures.push('ToolsBirthdayCard.vue: o nascimento escolhe somente dia e mês.');
}

if (!birthdayCard.includes(':reference-year="celebrationYear"')) {
  failures.push(
    'ToolsBirthdayCard.vue: o seletor de dia e mês deve usar o ano da comemoração como referência.',
  );
}

if (birthdayCard.indexOf('<AppYearInput') > birthdayCard.indexOf('<AppDateInput')) {
  failures.push('ToolsBirthdayCard.vue: o ano deve ser escolhido antes do dia e do mês.');
}

if (!appDateInput.includes('effectiveReferenceYear')) {
  failures.push('AppDateInput.vue: o modo dia/mês deve respeitar o ano de referência.');
}

if (
  !dateConverter.includes('<AppInternationalFixedDateInput') ||
  !dateConverter.includes('disable: !fixedYearIsLeap.value') ||
  !dateConverter.includes("fixedKind.value === 'leap-day'") ||
  !dateConverter.includes('isGregorianLeapYear') ||
  !dateConverter.includes('education-converter__fixed-fields--reserved') ||
  !dateConverter.includes('visibility: hidden')
) {
  failures.push(
    'EducationDateConverter.vue: a data IFC deve usar o seletor compartilhado, bloquear o Dia Bissexto em anos comuns e preservar a altura dos controles.',
  );
}

if (
  !appInternationalFixedDateInput.includes('v-for="dayOption in 28"') ||
  !appInternationalFixedDateInput.includes('pickerMonth >= 13') ||
  !appInternationalFixedDateInput.includes('hide-bottom-space')
) {
  failures.push(
    'AppInternationalFixedDateInput.vue: o seletor IFC deve oferecer 13 meses, 28 dias e um único campo alinhado.',
  );
}

if (/:hint=|formatHint/.test(appDateInput)) {
  failures.push('AppDateInput.vue: a dica inferior não deve desalinhár os formulários.');
}

if (!appDateInput.includes('hide-bottom-space') || !appYearInput.includes('hide-bottom-space')) {
  failures.push(
    'Seletores compartilhados: o espaço inferior invisível não deve desalinhár linhas.',
  );
}

if (
  !localFavorites.includes('align-items: start') ||
  !localFavorites.includes('min-height: 56px')
) {
  failures.push('ToolsLocalFavorites.vue: campos e ação devem começar e terminar alinhados.');
}

for (const [componentName, source] of [
  ['AppDateInput.vue', appDateInput],
  ['AppInternationalFixedDateInput.vue', appInternationalFixedDateInput],
  ['AppYearInput.vue', appYearInput],
]) {
  if (!source.includes('app-picker-popup-shell')) {
    failures.push(`${componentName}: o popup deve remover a borda fantasma externa.`);
  }
}

if (!appStyles.includes('.app-picker-popup-shell')) {
  failures.push('src/css/app.scss: falta a superfície única dos seletores compartilhados.');
}

for (const [surfaceName, source] of [
  ['Feriados12Calendario.vue', holidays12],
  ['Feriados13Calendario.vue', holidays13],
  ['Fases12Lua.vue', moonPhases12],
  ['Fases13Lua.vue', moonPhases13],
]) {
  if (!source.includes('<CalendarEquivalentDateTooltip')) {
    failures.push(`${surfaceName}: falta a equivalência com o calendário oposto.`);
  }
}

for (const [surfaceName, source] of [
  ['Feriados12Calendario.vue', holidays12],
  ['Fases12Lua.vue', moonPhases12],
]) {
  if (!source.includes('calendar-label="IFC"')) {
    failures.push(`${surfaceName}: a tooltip do calendário fixo deve usar somente IFC.`);
  }
}

for (const [surfaceName, source] of [
  ['Calendario12Meses.vue', calendar12],
  ['Calendario13Meses.vue', calendar13],
]) {
  if (!source.includes('<CalendarTodayButton')) {
    failures.push(`${surfaceName}: ambos os calendários devem oferecer o mesmo botão Hoje.`);
  }
}

if (
  !indexPage.includes('showFixedCalendarMobile') ||
  !indexPage.includes('calendar-column--active') ||
  !indexPage.includes('calendar-mobile-view-switch') ||
  !indexPage.includes('calendar.mobileComparisonHint') ||
  !indexPage.includes('screen_rotation')
) {
  failures.push(
    'IndexPage.vue: o seletor móvel deve manter cada calendário com seus cards e orientar a comparação lado a lado.',
  );
}

if (
  agents &&
  (!agents.includes('app-action--secondary') ||
    !agents.includes('não usam o sufixo `-feira`') ||
    !agents.includes('docs/UI_COLOR_PALETTE.md') ||
    !agents.includes('docs/UI_CARD_SYSTEM.md') ||
    !agents.includes('EducationContentCard') ||
    !agents.includes('EducationClosingNotice') ||
    !agents.includes('Nunca use o seletor nativo `type="date"`') ||
    !agents.includes('abreviatura `IFC`'))
) {
  failures.push(
    'AGENTS.md: as regras de botões, cards, dias comparativos e paleta precisam permanecer documentadas.',
  );
}

if (failures.length) {
  console.error('A auditoria da interface encontrou divergências:\n');
  console.error(failures.map((failure) => `- ${failure}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(
    'Padrões da interface auditados: formulários, avatares, datas e imagens, cores, cards, avisos, botões, navegação e rodapé.',
  );
}

function collectFiles(directoryPath, predicate) {
  const files = [];

  for (const entry of fs.readdirSync(directoryPath, { withFileTypes: true })) {
    const entryPath = path.join(directoryPath, entry.name);

    if (entry.isDirectory()) files.push(...collectFiles(entryPath, predicate));
    else if (predicate(entryPath)) files.push(entryPath);
  }

  return files;
}
