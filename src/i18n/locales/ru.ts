import type { TranslationDictionary } from "@/i18n/locales/types";

export const ru: TranslationDictionary = {
  navigation: {
    home: "Главная",
    signIn: "Войти",
    dashboard: "Панель",
    language: "Язык",
  },
  locales: {
    ru: "Русский",
    kk: "Казахский",
  },
  landing: {
    eyebrow: "AI Booking Manager",
    title: "Основа для управления клиентскими диалогами и записями",
    description:
      "Kazakhstan-first SaaS для салонов красоты, барбершопов и независимых бьюти-специалистов.",
    primaryAction: "Открыть вход",
    secondaryAction: "Открыть панель",
    scopeTitle: "MVP в разработке",
    scopeDescription:
      "Сейчас доступен только интерфейсный фундамент. Авторизация, данные и бронирования будут добавлены отдельными этапами.",
    localeTitle: "Локализация с первого этапа",
    localeDescription:
      "Интерфейс подготовлен для русского и казахского языков. Русский используется по умолчанию.",
  },
  signIn: {
    title: "Вход",
    description: "Страница-плейсхолдер для будущей аутентификации.",
    placeholder: "Аутентификация ещё не подключена.",
  },
  dashboard: {
    title: "Панель управления",
    description: "Страница-плейсхолдер для будущего рабочего пространства.",
    placeholder: "Данные организации и рабочие инструменты появятся на следующих этапах.",
  },
  common: {
    development: "Разработка",
    productName: "AI Booking Manager",
  },
};
