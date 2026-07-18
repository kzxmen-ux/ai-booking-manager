export interface TranslationDictionary {
  navigation: {
    dashboard: string;
    home: string;
    language: string;
    navigationLabel: string;
    services: string;
    signIn: string;
    staff: string;
  };
  locales: {
    kk: string;
    ru: string;
  };
  landing: {
    description: string;
    category: string;
    primaryAction: string;
    preview: {
      bookingTitle: string;
      customerName: string;
      duration: string;
      durationLabel: string;
      message: string;
      messageLabel: string;
      reservationNote: string;
      schedule: readonly { availability: string; time: string }[];
      scheduleTitle: string;
      service: string;
      serviceLabel: string;
      status: string;
      staff: string;
      staffLabel: string;
      systemMessage: string;
      time: string;
      timeLabel: string;
      title: string;
      weekdays: readonly string[];
    };
    title: string;
    secondaryAction: string;
    valuePoints: readonly string[];
  };
  signIn: {
    configurationRequired: string;
    description: string;
    emailLabel: string;
    passwordConfirmationLabel: string;
    errors: {
      confirmationFailed: string;
      emailAlreadyRegistered: string;
      emailNotConfirmed: string;
      emailRateLimitExceeded: string;
      invalidEmail: string;
      invalidCredentials: string;
      invalidProjectConfiguration: string;
      networkFailure: string;
      passwordMismatch: string;
      signUpDisabled: string;
      unavailable: string;
      weakPassword: string;
    };
    hidePassword: string;
    loading: string;
    passwordLabel: string;
    showPassword: string;
    signInTab: string;
    signOut: string;
    signUpTab: string;
    signedUp: string;
    submitSignIn: string;
    submitSignUp: string;
    title: string;
  };
  dashboard: {
    configurationRequired: string;
    description: string;
    nextStep: string;
    organizationLabel: string;
    resolutionRequiredDescription: string;
    resolutionRequiredTitle: string;
    roleLabel: string;
    roles: {
      admin: string;
      owner: string;
      staff: string;
    };
    setupReadyDescription: string;
    setupReadyTitle: string;
    title: string;
    unavailableDescription: string;
    unavailableTitle: string;
  };
  businessSetup: {
    actions: {
      activate: string;
      add: string;
      cancel: string;
      confirmDeactivate: string;
      deactivate: string;
      edit: string;
      save: string;
    };
    errors: {
      conflict: string;
      forbidden: string;
      invalidInput: string;
      notFound: string;
      unavailable: string;
    };
    readOnly: string;
    status: {
      active: string;
      inactive: string;
    };
  };
  services: {
    activeLabel: string;
    addAction: string;
    createTitle: string;
    description: string;
    descriptionKkLabel: string;
    descriptionRuLabel: string;
    durationLabel: string;
    durationUnit: string;
    editTitle: string;
    emptyDescription: string;
    emptyTitle: string;
    loading: string;
    nameKkLabel: string;
    nameRuLabel: string;
    priceLabel: string;
    successActivated: string;
    successCreated: string;
    successDeactivated: string;
    successUpdated: string;
    title: string;
    validation: {
      duration: string;
      nameKk: string;
      nameRu: string;
      price: string;
    };
  };
  staff: {
    activeLabel: string;
    addAction: string;
    assignedServices: string;
    assignmentEmpty: string;
    assignmentLabel: string;
    assignmentPlaceholder: string;
    createTitle: string;
    description: string;
    displayNameLabel: string;
    editTitle: string;
    emptyDescription: string;
    emptyTitle: string;
    loading: string;
    phoneLabel: string;
    roleTitleLabel: string;
    successActivated: string;
    successAssigned: string;
    successCreated: string;
    successDeactivated: string;
    successRemoved: string;
    successUpdated: string;
    title: string;
    unassignAction: string;
    validation: {
      displayName: string;
      phone: string;
      roleTitle: string;
      service: string;
    };
  };
  onboarding: {
    alreadyHasOrganization: string;
    configurationError: string;
    description: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    errors: {
      invalidDisplayName: string;
      invalidOrganizationName: string;
      unavailable: string;
    };
    loading: string;
    organizationNameLabel: string;
    organizationNamePlaceholder: string;
    resolutionRequiredDescription: string;
    resolutionRequiredTitle: string;
    submit: string;
    success: string;
    title: string;
  };
  common: {
    productName: string;
  };
}
