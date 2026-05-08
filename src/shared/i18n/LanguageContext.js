import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  LANGUAGE_MODES,
  LANGUAGE_OPTIONS,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  translations,
} from "./translations";

const DEFAULT_LANGUAGE = LANGUAGE_MODES.ZH_HANS;

const LanguageContext = createContext({
  languageMode: LANGUAGE_MODES.SYSTEM,
  language: DEFAULT_LANGUAGE,
  languageOptions: LANGUAGE_OPTIONS,
  isReady: false,
  setLanguageMode: async () => {},
  t: (key, fallback, params) => interpolate(fallback ?? key, params),
});

function normalizeMode(mode) {
  if (
    mode === LANGUAGE_MODES.SYSTEM ||
    mode === LANGUAGE_MODES.ZH_HANS ||
    mode === LANGUAGE_MODES.EN
  ) {
    return mode;
  }

  return LANGUAGE_MODES.SYSTEM;
}

function detectSystemLanguage() {
  const locale =
    typeof Intl !== "undefined" &&
    Intl.DateTimeFormat?.().resolvedOptions?.().locale
      ? Intl.DateTimeFormat().resolvedOptions().locale
      : "";
  const normalizedLocale = String(locale).toLowerCase();

  if (normalizedLocale.startsWith("zh")) {
    return LANGUAGE_MODES.ZH_HANS;
  }

  return LANGUAGE_MODES.EN;
}

function resolveLanguage(mode) {
  if (mode === LANGUAGE_MODES.SYSTEM) {
    return detectSystemLanguage();
  }

  if (SUPPORTED_LANGUAGES.includes(mode)) {
    return mode;
  }

  return DEFAULT_LANGUAGE;
}

function getNestedValue(source, path) {
  return String(path)
    .split(".")
    .reduce((cursor, segment) => {
      if (!cursor || typeof cursor !== "object") return undefined;
      return cursor[segment];
    }, source);
}

function interpolate(template, params) {
  if (!params || typeof template !== "string") {
    return template;
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
    if (params[name] === undefined || params[name] === null) {
      return "";
    }
    return String(params[name]);
  });
}

export function LanguageProvider({ children }) {
  const [languageMode, setLanguageModeState] = useState(LANGUAGE_MODES.SYSTEM);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        const savedMode = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (mounted) {
          setLanguageModeState(normalizeMode(savedMode));
        }
      } catch (error) {
        console.warn("Failed to load language mode", error);
        if (mounted) {
          setLanguageModeState(LANGUAGE_MODES.SYSTEM);
        }
      } finally {
        if (mounted) {
          setIsReady(true);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const language = resolveLanguage(languageMode);

  const setLanguageMode = useCallback(async (nextMode) => {
    const normalizedMode = normalizeMode(nextMode);
    setLanguageModeState(normalizedMode);

    try {
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, normalizedMode);
    } catch (error) {
      console.warn("Failed to save language mode", error);
    }
  }, []);

  const t = useCallback(
    (key, fallback, params) => {
      const currentValue = getNestedValue(translations[language], key);
      const fallbackValue =
        currentValue ??
        getNestedValue(translations[DEFAULT_LANGUAGE], key) ??
        fallback ??
        key;

      return interpolate(fallbackValue, params);
    },
    [language],
  );

  const value = useMemo(
    () => ({
      languageMode,
      language,
      languageOptions: LANGUAGE_OPTIONS,
      isReady,
      setLanguageMode,
      t,
    }),
    [isReady, language, languageMode, setLanguageMode, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
