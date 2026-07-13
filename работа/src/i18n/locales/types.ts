export interface TranslationDictionary {
  navigation: {
    home: string;
    signIn: string;
    dashboard: string;
    language: string;
  };
  locales: {
    ru: string;
    kk: string;
  };
  landing: {
    eyebrow: string;
    title: string;
    description: string;
    primaryAction: string;
    secondaryAction: string;
    scopeTitle: string;
    scopeDescription: string;
    localeTitle: string;
    localeDescription: string;
  };
  signIn: {
    title: string;
    description: string;
    placeholder: string;
  };
  dashboard: {
    title: string;
    description: string;
    placeholder: string;
  };
  common: {
    development: string;
    productName: string;
  };
}
