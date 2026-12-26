import ptBR from './pt-BR';
import enUS from './en-US';
import frFR from './fr-FR';
import esES from './es-ES';
import deDE from './de-DE';
import ruRU from './ru-RU';
import itIT from './it-IT';
import zhCN from './zh-CN';
import jaJP from './ja-JP';
import arSA from './ar-SA';
import hiIN from './hi-IN';
import koKR from './ko-KR';
import { communityMessages } from './community';
import { communityRegistrationMessages } from './communityRegistration';
import { communityOperationsMessages } from './communityOperations';
import { communityProfileManagementMessages } from './communityProfileManagement';
import { communityFeedbackTranslations } from './communityFeedbackTranslations';
import { privacyMessages, policyLabels } from './privacy';
import { educationMessages } from './education';
import { productNavigationMessages } from './productNavigation';
import { datePickerMessages } from './datePicker';
import { plannerExtensionMessages } from './plannerTranslations';

/* ===========================================================
   REGISTRO DOS CATÁLOGOS DE TRADUÇÃO DA INTERFACE
=========================================================== */

const messages = {
  'pt-BR': ptBR,
  'en-US': enUS,
  'fr-FR': frFR,
  'es-ES': esES,
  'de-DE': deDE,
  'ru-RU': ruRU,
  'it-IT': itIT,
  'zh-CN': zhCN,
  'ja-JP': jaJP,
  'ar-SA': arSA,
  'hi-IN': hiIN,
  'ko-KR': koKR,
};

/* ===========================================================
   EXTENSÃO ISOLADA DA PÁGINA COMUNITÁRIA
=========================================================== */

Object.entries(messages).forEach(([locale, catalog]) => {
  catalog.community = {
    ...communityMessages[locale],
    ...communityRegistrationMessages[locale],
    ...communityOperationsMessages[locale],
    ...communityProfileManagementMessages[locale],
    ...communityFeedbackTranslations[locale],
  };
  catalog.privacy = privacyMessages[locale];
  catalog.terms = policyLabels[locale].terms;
  catalog.notFound = policyLabels[locale].notFound;
  catalog.education = {
    ...educationMessages[locale],
    tools: {
      ...educationMessages[locale].tools,
      planner: {
        ...educationMessages[locale].tools.planner,
        ...plannerExtensionMessages[locale],
      },
    },
  };
  catalog.productNavigation = productNavigationMessages[locale];
  catalog.datePicker = datePickerMessages[locale];
});

export default messages;
