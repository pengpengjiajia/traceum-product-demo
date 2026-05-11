import translationsData from "./translations.data.json";

export const LANGUAGE_STORAGE_KEY = "app_language_mode";

export const LANGUAGE_MODES = Object.freeze({
  SYSTEM: "system",
  ZH_HANS: "zh-Hans",
  EN: "en",
});

export const SUPPORTED_LANGUAGES = Object.freeze([
  LANGUAGE_MODES.ZH_HANS,
  LANGUAGE_MODES.EN,
]);

export const LANGUAGE_OPTIONS = Object.freeze([
  {
    value: LANGUAGE_MODES.SYSTEM,
    labelKey: "settings.language.options.system",
  },
  {
    value: LANGUAGE_MODES.ZH_HANS,
    labelKey: "settings.language.options.zhHans",
  },
  {
    value: LANGUAGE_MODES.EN,
    labelKey: "settings.language.options.en",
  },
]);

export const translations = Object.freeze(translationsData);
