# AI Booking Manager — Design System

**Status:** Active
**Applies to:** Landing page, authentication, dashboard, calendar, booking management, public booking, AI chat, settings, future integrations and billing
**Stack:** Next.js App Router, React, TypeScript, Tailwind CSS
**Locales:** Russian and Kazakh
**Timezone:** Asia/Almaty
**Currency:** KZT

---

## 1. Purpose

This document is the source of truth for all product UI and UX decisions. Every interface change must follow it.

The product must feel:

- premium;
- calm;
- modern;
- trustworthy;
- fast;
- clear;
- consistent;
- practical for small and medium businesses in Kazakhstan.

The interface must not look like a generic admin template, hackathon prototype, crypto dashboard, or a collection of unrelated Tailwind components.

---

## 2. Design Direction

### 2.1 Reference direction

Use the following products only as inspiration:

- Stripe — clarity and trust;
- Linear — structure and precision;
- Apple — restraint and spacing;
- Vercel — modern product presentation;
- Raycast — dense but calm interactions.

Never copy their layouts, wording, illustrations, icons, or component structures directly.

### 2.2 Emotional goal

A user should immediately feel:

1. This product is serious.
2. This product is easy to understand.
3. This product saves time.
4. This product is safe for business use.
5. This product is modern without being flashy.
6. This product was built with attention to detail.

### 2.3 Core principles

#### Clarity before decoration

Every screen must show:

- where the user is;
- what they can do;
- what happened;
- what needs attention;
- what the next logical action is.

#### Quiet confidence

The product should feel expensive because it is precise, not because it uses glow, noise, or dramatic animation.

#### One primary action

Each page or major section should have one visually dominant action. Secondary actions must be quieter.

#### Progressive disclosure

Show the essential workflow first. Reveal advanced settings only when needed.

#### Reuse over invention

Do not create a new pattern when an existing component can solve the same problem.

#### Business-first UX

The target user may not be technical. Use direct language and predictable controls.

---

## 3. Brand Personality and Voice

The brand voice is:

- intelligent;
- helpful;
- calm;
- respectful;
- efficient;
- concise;
- practical.

The brand must never sound:

- arrogant;
- childish;
- robotic;
- vague;
- overly technical;
- manipulative;
- excessively enthusiastic.

### 3.1 Interface copy

Good:

- `Сохранить изменения`
- `Запись подтверждена`
- `Выберите свободное время`
- `Клиент получит уведомление`
- `Настройка займёт около 2 минут`

Avoid:

- `Ура! Всё готово!`
- `Произошла магия`
- `Невероятная AI-функция`
- `Супер мощный менеджер`
- `Нажмите сюда, чтобы продолжить ваше путешествие`

### 3.2 Localization

Russian and Kazakh are equal product languages.

Rules:

- All user-facing strings must come from the localization system.
- Never hardcode Russian or Kazakh copy inside components.
- Allow labels and buttons to grow for longer Kazakh translations.
- Do not depend on fixed text widths.
- Navigation items must support two-line wrapping when necessary.
- Tables must not use rigid columns that break localization.
- Both locales must be tested before approval.

### 3.3 Terminology consistency

Use the same term everywhere.

Recommended Russian terms:

- Запись
- Клиент
- Услуга
- Сотрудник
- Расписание
- Календарь
- Подтверждение
- Отмена
- Перенос
- Настройки
- Организация
- Интеграции

Kazakh terminology must remain consistent across all screens and should be reviewed by a fluent speaker before release.

---

## 4. Theme Strategy

### 4.1 Default theme

The default theme is light.

Use:

- warm-neutral page background;
- white or near-white surfaces;
- subtle borders;
- restrained shadows;
- dark neutral typography;
- one primary accent color;
- semantic colors only for meaning.

### 4.2 Dark mode

Dark mode may be added later, but only as a complete system.

Do not create partial dark mode. It must support all components, charts, tables, overlays, forms, states, and accessibility requirements.

---

## 5. Color System

All colors must be reusable design tokens. Do not scatter arbitrary hex values through components.

### 5.1 Primary palette

Recommended direction: deep indigo / violet-blue.

```css
:root {
  --color-primary-50:  #f5f3ff;
  --color-primary-100: #ede9fe;
  --color-primary-200: #ddd6fe;
  --color-primary-300: #c4b5fd;
  --color-primary-400: #a78bfa;
  --color-primary-500: #8b5cf6;
  --color-primary-600: #7c3aed;
  --color-primary-700: #6d28d9;
  --color-primary-800: #5b21b6;
  --color-primary-900: #4c1d95;
  --color-primary-950: #2e1065;

  --color-primary: var(--color-primary-600);
  --color-primary-hover: var(--color-primary-700);
  --color-primary-active: var(--color-primary-800);
}
```

If contrast fails, use a darker token.

### 5.2 Neutral palette

```css
:root {
  --color-neutral-0:   #ffffff;
  --color-neutral-25:  #fcfcfd;
  --color-neutral-50:  #f8fafc;
  --color-neutral-100: #f1f5f9;
  --color-neutral-200: #e2e8f0;
  --color-neutral-300: #cbd5e1;
  --color-neutral-400: #94a3b8;
  --color-neutral-500: #64748b;
  --color-neutral-600: #475569;
  --color-neutral-700: #334155;
  --color-neutral-800: #1e293b;
  --color-neutral-900: #0f172a;
  --color-neutral-950: #020617;
}
```

### 5.3 Semantic colors

```css
:root {
  --color-success-50:  #ecfdf5;
  --color-success-100: #d1fae5;
  --color-success-600: #059669;
  --color-success-700: #047857;

  --color-warning-50:  #fffbeb;
  --color-warning-100: #fef3c7;
  --color-warning-600: #d97706;
  --color-warning-700: #b45309;

  --color-danger-50:   #fef2f2;
  --color-danger-100:  #fee2e2;
  --color-danger-600:  #dc2626;
  --color-danger-700:  #b91c1c;

  --color-info-50:     #eff6ff;
  --color-info-100:    #dbeafe;
  --color-info-600:    #2563eb;
  --color-info-700:    #1d4ed8;
}
```

### 5.4 Surface tokens

```css
:root {
  --background: #f8fafc;
  --surface: #ffffff;
  --surface-subtle: #fcfcfd;
  --surface-muted: #f1f5f9;
  --surface-hover: #f8fafc;

  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --border-subtle: #eef2f7;

  --text-primary: #0f172a;
  --text-secondary: #475569;
  --text-muted: #64748b;
  --text-disabled: #94a3b8;
  --text-inverse: #ffffff;
}
```

### 5.5 Color rules

- Primary color is for main actions, selected navigation, active states, and focus.
- Do not use primary color as a large decorative background.
- Red means destructive action, error, or urgent risk only.
- Green means success or healthy state only.
- Yellow/orange means attention or warning only.
- Blue means information.
- Never communicate status through color alone.
- Pair color with text, icons, labels, or patterns.
- Never use more than one strong accent color in the same view.

---

## 6. Typography

### 6.1 Font family

Use a clean sans-serif with strong Cyrillic and Kazakh support.

```css
font-family:
  Inter,
  ui-sans-serif,
  system-ui,
  -apple-system,
  BlinkMacSystemFont,
  "Segoe UI",
  sans-serif;
```

A hosted font must:

- support Cyrillic and Kazakh characters;
- load efficiently;
- include regular, medium, semibold, and bold weights;
- avoid layout shift.

### 6.2 Font weights

- 400: body text;
- 500: controls and labels;
- 600: section titles and important labels;
- 700: major marketing headlines only.

Avoid 800 and 900 in product UI.

### 6.3 Type scale

```text
Display XL: 56px / 64px / 700
Display L:  48px / 56px / 700
Display M:  40px / 48px / 700

Heading 1: 32px / 40px / 600–700
Heading 2: 24px / 32px / 600
Heading 3: 20px / 28px / 600
Heading 4: 18px / 26px / 600

Body L: 18px / 28px / 400
Body M: 16px / 24px / 400
Body S: 14px / 20px / 400
Caption: 12px / 16px / 500
```

### 6.4 Typography rules

- Main product page titles: 24–32 px.
- Card titles: 14–18 px.
- Form labels: 14 px, medium.
- Input text: at least 16 px on mobile.
- Critical secondary copy: not smaller than 14 px.
- Do not center long text blocks.
- Do not use uppercase for long labels.
- Marketing body width: approximately 60–72 characters.

---

## 7. Spacing System

Use an 8-point foundation with 4-point increments for smaller adjustments.

Approved values:

```text
0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128
```

Rules:

- 4–8 px: tightly related items;
- 12–16 px: inside small controls;
- 16–24 px: inside cards;
- 24–32 px: between product sections;
- 48–96 px: between marketing sections;
- no arbitrary values such as 13, 19, 27, or 37 px unless optically necessary;
- repeated structures must use identical spacing.

---

## 8. Layout System

### 8.1 Marketing widths

```text
Narrow text: 720px
Standard content: 1120px
Wide content: 1280px
Full-width visual: 1440px
```

Page padding:

```text
Mobile: 16px
Small tablet: 24px
Desktop: 32px
Large desktop: 48px
```

### 8.2 Dashboard shell

- sidebar: 248–272 px;
- collapsed sidebar: 72–80 px;
- top bar: 64 px;
- content padding: 24–32 px;
- content maximum width: 1440 px when appropriate;
- forms should not stretch excessively;
- tables and calendars may use full width.

### 8.3 Grid

Use a 12-column desktop grid.

Common patterns:

- 3 KPI cards: 4 + 4 + 4;
- main + aside: 8 + 4;
- calendar + detail: 9 + 3;
- settings form: centered 8 columns or 7 + 5;
- dashboard overview: 8 + 4.

### 8.4 Page structure

A product page should contain:

1. optional breadcrumb;
2. page header;
3. title;
4. optional description;
5. primary action;
6. optional secondary action;
7. content;
8. loading/empty/error states;
9. optional supporting aside.

Do not place unrelated actions in the page header.

---

## 9. Responsive Behavior

Use mobile-first responsive design.

```text
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

### 9.1 Mobile principles

Mobile is not a scaled-down desktop.

On mobile:

- sidebar becomes a drawer or bottom navigation;
- primary action stays easy to reach;
- forms stack vertically;
- wide tables become cards or intentional horizontal scroll;
- dialogs may become full-screen;
- calendar uses day or agenda view;
- touch targets are at least 44 × 44 px;
- critical actions remain available;
- metadata may be simplified, not removed blindly.

### 9.2 Tablet principles

Tablet may use:

- collapsible sidebar;
- two-column settings;
- compact calendar;
- drawers for detail views;
- reduced page padding.

---

## 10. Border Radius

Approved tokens:

```text
radius-xs: 4px
radius-sm: 6px
radius-md: 8px
radius-lg: 12px
radius-xl: 16px
radius-2xl: 20px
radius-full: 9999px
```

Usage:

- inputs and buttons: 8–10 px;
- cards: 12–16 px;
- dialogs: 16–20 px;
- badges and avatars: full.

Avoid using very large radii on small controls or mixing many radius styles on one page.

---

## 11. Shadows and Elevation

Use borders before shadows.

```css
--shadow-xs: 0 1px 2px rgba(15, 23, 42, 0.05);
--shadow-sm: 0 1px 3px rgba(15, 23, 42, 0.08),
             0 1px 2px rgba(15, 23, 42, 0.04);
--shadow-md: 0 8px 24px rgba(15, 23, 42, 0.08);
--shadow-lg: 0 16px 40px rgba(15, 23, 42, 0.12);
```

Usage:

- cards: border-first, little or no shadow;
- dropdowns: small or medium shadow;
- dialogs: large shadow;
- tooltips: small shadow;
- floating panels: medium shadow.

Never use colored glow, heavy black shadows, or dramatic stacked shadows.

---

## 12. Icons

Use one icon family consistently. Recommended: Lucide Icons.

Rules:

- standard size: 16 or 20 px;
- navigation: 18–20 px;
- empty states: 24–40 px;
- consistent stroke width;
- ambiguous icons require labels or tooltips;
- do not mix outlined and filled libraries;
- do not use emoji as product icons.

---

## 13. Buttons

### 13.1 Required variants

- Primary
- Secondary
- Outline
- Ghost
- Destructive
- Link
- Icon-only

### 13.2 Sizes

```text
Small: 32px
Medium: 40px
Large: 48px
```

Default product button: 40 px.

### 13.3 Rules

- One primary button per section.
- Never place two equally strong primary buttons together.
- Use specific verbs: `Сохранить`, `Создать запись`, `Подтвердить`.
- Avoid vague labels such as `ОК`.
- Loading buttons preserve width and block repeated submission.
- Disabled buttons need sufficient contrast.
- Icon-only buttons need accessible names and tooltips.
- Do not put icons on every button.
- Never use gradients on buttons.

---

## 14. Form Controls

### 14.1 Field anatomy

A field may include:

1. label;
2. required indicator;
3. input;
4. helper text;
5. validation message.

### 14.2 Dimensions

- default height: 40–44 px;
- auth/marketing height: 48 px;
- horizontal padding: 12–14 px;
- border: 1 px;
- radius: 8–10 px;
- text: 16 px on mobile.

### 14.3 States

Every control must support:

- default;
- hover;
- focus;
- filled;
- disabled;
- read-only;
- error;
- success when meaningful;
- loading when meaningful.

### 14.4 Focus

Use a visible focus ring.

```css
box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.16);
border-color: var(--color-primary);
```

### 14.5 Validation

- Validate on submit.
- Validate on blur when helpful.
- Do not show errors before interaction.
- Place errors near the field.
- Explain how to fix the issue.
- Never show raw provider or database errors.
- Preserve values after failed validation.
- Use a form-level alert for server errors.

### 14.6 Date and time

- Use Asia/Almaty by default.
- Display 24-hour time.
- Disable unavailable slots clearly.
- Do not allow impossible or overlapping selections.
- Distinguish date, time, duration, and timezone.

### 14.7 Phone input

- Default country: Kazakhstan.
- Support `+7`.
- Format consistently.
- Do not block paste.
- Show a clear example.
- Normalize values server-side.

---

## 15. Cards

Cards group related information; they are not decorative boxes.

### 15.1 Standard card

- white surface;
- 1 px subtle border;
- 12–16 px radius;
- 16–24 px padding;
- minimal or no shadow.

### 15.2 Interactive card

It must:

- show hover and focus states;
- have a clear clickable area;
- avoid conflicting nested click targets;
- support keyboard activation.

### 15.3 KPI card

Structure:

- short label;
- primary value;
- comparison or context;
- optional trend;
- optional icon.

Avoid decorative graphs without operational value.

---

## 16. Navigation

### 16.1 Sidebar

Recommended items:

- Обзор
- Календарь
- Записи
- Клиенты
- Услуги
- Сотрудники
- AI-менеджер
- Интеграции
- Настройки

Future modules should appear only when implemented.

Do not show unfinished navigation as if it works.

### 16.2 Sidebar behavior

- selected item uses a subtle primary-tinted background;
- organization switcher belongs at the top;
- account and settings belong near the bottom;
- collapsed mode preserves tooltips;
- mobile uses a drawer;
- icons and labels align consistently.

### 16.3 Top bar

May contain:

- context;
- search;
- notifications;
- locale switcher;
- profile menu;
- organization context.

Do not duplicate page actions unnecessarily.

---

## 17. Tables

Tables are for structured records, not every type of content.

Support:

- clear headers;
- sorting where meaningful;
- pagination or virtual loading;
- filters;
- row actions;
- empty state;
- loading skeleton;
- error state;
- bulk selection where needed.

Visual rules:

- header text: 12–13 px, medium;
- body text: 14 px;
- row height: 48–56 px;
- subtle dividers;
- no heavy cell borders;
- numbers right-aligned;
- text left-aligned;
- compact action column;
- sticky header for long tables.

On mobile, convert to cards or use intentional horizontal scroll. Never shrink text to unreadable sizes.

---

## 18. Status Badges

Variants:

- Neutral
- Primary
- Success
- Warning
- Danger
- Info

Booking status mapping:

```text
pending    → warning
confirmed  → success
rejected   → danger or neutral
cancelled  → neutral or danger
completed  → info or success
no_show    → danger
```

Badges must contain text. Never use a colored dot alone.

---

## 19. Alerts, Toasts, and Notifications

### 19.1 Inline alerts

Use for information tied to the current page or form.

Variants:

- Info
- Success
- Warning
- Error

### 19.2 Toasts

Use for brief confirmations such as:

- saved;
- copied;
- invitation sent;
- booking updated.

Do not use a toast for a critical error that requires action.

Toast rules:

- consistent location;
- non-blocking;
- readable duration;
- dismissible;
- maximum three visible at once.

---

## 20. Dialogs and Drawers

Use dialogs for:

- confirmation;
- focused short forms;
- destructive actions;
- compact details.

Use drawers for:

- booking details;
- client details;
- quick edit;
- mobile navigation;
- preserving page context.

Rules:

- one clear title;
- concise description;
- primary action visually clear;
- focus trap;
- Escape closes when safe;
- closing restores focus;
- destructive confirmation names the affected object.

Do not place complex multi-step workflows in small dialogs.

---

## 21. Empty States

Every data-driven screen needs an empty state.

It should explain:

1. what the section is;
2. why it is empty;
3. what the user can do next.

Example:

```text
Пока нет услуг

Добавьте первую услугу, чтобы клиенты могли выбрать её при записи.

[Добавить услугу]
```

Avoid `No data`, blank panels, and large meaningless illustrations.

---

## 22. Loading States

Use the least disruptive loading pattern.

### 22.1 Skeletons

Use for:

- dashboard cards;
- tables;
- profile panels;
- page-level data.

Skeletons should resemble the final layout.

### 22.2 Spinners

Use for:

- buttons;
- small inline actions;
- short indeterminate operations.

### 22.3 Optimistic UI

Use only when rollback is safe and the action is reversible.

Do not optimistically confirm a booking if server validation may reject availability or overlap.

---

## 23. Error States

Errors must be calm and actionable.

Good:

- `Не удалось сохранить изменения. Проверьте соединение и попробуйте ещё раз.`
- `Это время уже занято. Выберите другой интервал.`
- `Ссылка подтверждения устарела. Запросите новое письмо.`

Avoid:

- raw stack traces;
- provider error codes;
- database messages;
- vague `Something went wrong` with no recovery.

Whenever possible provide Retry, Return, Edit, or another safe next step.

---

## 24. Authentication Screens

Authentication should feel simple and trustworthy.

Desktop:

- centered form card or restrained split layout;
- maximum form width: 420–460 px;
- clear product identity;
- concise headline;
- minimal supporting copy.

Mobile:

- full-width content;
- 16–24 px padding;
- no oversized illustration area.

Sign-in should include:

- email;
- password;
- password visibility toggle;
- submit;
- registration switch;
- localized errors;
- loading state.

Avoid giant gradients, animated blobs, fake testimonials, and social proof clutter.

---

## 25. Landing Page

Recommended section order:

1. Header
2. Hero
3. Trust/value proof
4. How it works
5. Core features
6. Booking workflow
7. Audience/use cases
8. Product preview
9. Pricing only when real
10. FAQ
11. Final CTA
12. Footer

Do not present unfinished features or integrations as available.

### 25.1 Hero

Include:

- outcome-focused headline;
- concise supporting paragraph;
- one primary CTA;
- optional secondary CTA;
- real product visual.

Avoid generic AI slogans.

Example direction:

```text
AI-менеджер, который принимает записи за вас
```

Support copy may mention:

- 24/7 availability;
- fewer missed requests;
- automatic or manual confirmation;
- Russian and Kazakh support.

### 25.2 Screenshots

Use real product UI with realistic Kazakhstan-based sample data. Do not expose personal data or fake unavailable features.

---

## 26. Dashboard Overview

The dashboard should answer:

- What is happening today?
- What needs attention?
- What changed?
- What should I do next?

Recommended modules:

- today’s bookings;
- pending requests;
- upcoming clients;
- capacity/availability;
- quick actions;
- recent activity;
- setup progress.

Avoid vanity metrics.

### 26.1 First-time dashboard

Show a setup checklist:

1. Add organization details
2. Add services
3. Add staff
4. Configure working hours
5. Test booking flow
6. Publish booking link

Progress must represent real completion.

---

## 27. Calendar

The calendar is a core operational screen.

Possible views:

- day;
- week;
- agenda/list;
- month later if useful.

Default: day or week.

Booking blocks should show:

- time;
- client name;
- service;
- status;
- staff;
- optional short note.

Calendar behavior:

- click booking to view;
- click empty slot to create;
- show current time;
- show working and unavailable hours;
- prevent overlaps;
- provide keyboard-accessible alternatives;
- do not rely only on drag-and-drop.

Mobile should use agenda or day timeline, not a compressed desktop week grid.

---

## 28. Booking Management

Booking detail hierarchy:

1. status;
2. date and time;
3. client;
4. service;
5. staff;
6. duration;
7. contact information;
8. source;
9. notes;
10. history and actions.

Possible actions:

- confirm;
- reject;
- cancel;
- reschedule;
- mark completed;
- mark no-show;
- contact client;
- add note.

Only show actions valid for the current status.

Clearly distinguish pending request, validated reservation, and completed confirmation.

---

## 29. Client Management

Client list may include:

- name;
- phone;
- last visit;
- next booking;
- total bookings;
- status/tag;
- actions.

Client profile may include:

- contact data;
- upcoming booking;
- booking history;
- notes;
- source;
- activity.

Do not turn the MVP into a dense CRM before necessary.

---

## 30. Services and Staff

### 30.1 Service display

Show:

- name;
- duration;
- price in KZT;
- active/inactive state;
- assigned staff count;
- booking availability.

### 30.2 Staff display

Show:

- name;
- role;
- services;
- working hours;
- booking status;
- avatar or initials.

### 30.3 Currency formatting

Preferred:

```text
12 000 ₸
```

Avoid `KZT 12000` and inconsistent separators.

---

## 31. AI Manager Interface

The AI interface should feel operational, not like a generic chatbot demo.

Desktop structure:

- conversation list or context panel;
- main conversation;
- customer and booking context;
- human handoff controls.

Mobile structure:

- conversation list;
- full-screen chat;
- collapsible context.

Differentiate:

- customer;
- AI;
- human operator;
- system event.

Recommended styles:

- customer: neutral surface;
- AI: subtle primary-tinted surface;
- human operator: restrained secondary style;
- system event: centered metadata.

Support message types:

- text;
- proposed booking;
- availability options;
- confirmation;
- system status;
- handoff notice;
- error and retry.

Never visually imply that an unvalidated AI action is final.

Clearly distinguish:

- detected intent;
- proposed action;
- validated action;
- completed action;
- needs human review.

### 31.1 Human handoff

When handoff occurs:

- show a clear status banner;
- identify who controls the conversation;
- disable conflicting AI actions;
- preserve history;
- allow return to AI when appropriate.

---

## 32. Public Booking Experience

The public booking flow must be simpler than the dashboard.

Goals:

- no account required;
- minimal friction;
- mobile-first;
- clear business identity;
- transparent date/time selection;
- clear confirmation state;
- Russian and Kazakh support.

Recommended flow:

1. Welcome/business identity
2. Select service
3. Select staff or any available
4. Select date/time
5. Enter contact details
6. Review
7. Submit
8. Confirmation or pending approval

On mobile use a compact indicator such as `Шаг 2 из 5`, not a wide desktop stepper.

Show business name, service, price, duration, timezone, and relevant cancellation information.

Never use manipulative urgency.

---

## 33. Settings

Recommended sections:

- Organization
- Profile
- Booking rules
- Working hours
- Notifications
- Languages
- Integrations
- Team
- Subscription later
- Security

Desktop:

- left sub-navigation;
- main form;
- optional explanation panel.

Mobile:

- section list;
- full-screen detail pages.

Use one save model consistently. For MVP, explicit Save is preferred for business rules.

---

## 34. Onboarding

Onboarding should help the user reach a working booking flow quickly.

Principles:

- no long marketing tour;
- show progress;
- allow safe exit and return;
- preserve entered data;
- explain why each step matters.

Recommended steps:

1. Organization name and type
2. Language and timezone
3. First service
4. First staff member
5. Working hours
6. Confirmation mode
7. Test booking
8. Booking link

Final screen should include:

- public booking link;
- copy action;
- test action;
- next recommended step;
- dashboard entry.

---

## 35. Motion and Animation

Animation should improve comprehension.

```text
Fast: 100–150ms
Standard: 180–220ms
Slow: 250–320ms
```

Recommended easing:

```css
cubic-bezier(0.2, 0.8, 0.2, 1)
```

Appropriate uses:

- button feedback;
- dropdown opening;
- dialog transition;
- drawer slide;
- list insertion;
- skeleton fade;
- toast entrance;
- accordion expansion.

Avoid:

- bounce;
- elastic motion;
- continuous pulsing;
- spinning decoration;
- parallax;
- dramatic zoom;
- animated background blobs;
- motion on every hover.

Respect `prefers-reduced-motion`.

---

## 36. Accessibility

Target WCAG 2.2 AA where practical.

Requirements:

- keyboard navigation;
- visible focus;
- semantic HTML;
- proper labels;
- accessible names;
- associated form errors;
- sufficient contrast;
- logical heading hierarchy;
- meaningful button text;
- screen-reader announcements where needed;
- touch targets at least 44 × 44 px;
- no information through color alone;
- reduced motion support;
- no inaccessible custom controls.

Never remove focus outlines without a replacement.

Dialogs require an accessible title, focus trap, Escape behavior, and focus restoration.

Update the document `lang` attribute when locale changes.

---

## 37. Content Density

Use three density levels.

### Comfortable

For:

- onboarding;
- authentication;
- landing;
- settings forms;
- public booking.

### Standard

For:

- dashboard;
- cards;
- booking details;
- client pages.

### Compact

For:

- calendar;
- tables;
- operational toolbars.

Do not use compact density for mobile forms or first-time workflows.

---

## 38. Data Visualization

Use charts only when they support decisions.

Appropriate metrics:

- bookings over time;
- confirmation rate;
- cancellation rate;
- service distribution;
- staff workload;
- response time later.

Rules:

- one question per chart;
- direct labels where possible;
- accessible legends;
- limited series;
- no 3D charts;
- no many-segment donut charts;
- no decorative charts;
- no fake precision;
- consistent date ranges;
- designed empty state.

---

## 39. Design Tokens and Tailwind Architecture

Define reusable tokens for:

- colors;
- typography;
- spacing;
- radii;
- shadows;
- z-index;
- motion;
- layout;
- breakpoints.

Use semantic names:

```css
--background
--surface
--text-primary
--border
--primary
--success
```

Avoid names like:

```css
--calendar-purple-box
--login-gray-text
```

Tailwind rules:

- prefer token-backed utilities;
- centralize component variants;
- avoid repeated long class strings;
- use `cn()` for conditional classes;
- use class-variance-authority or equivalent when variants become complex;
- avoid arbitrary values unless necessary;
- avoid inline styles for standard visual rules.

---

## 40. Component Architecture

Suggested structure:

```text
src/components/ui
  Primitive reusable components

src/components/layout
  App shell, sidebar, header, containers

src/features/<feature>/components
  Feature-specific components

src/features/<feature>/forms
  Feature forms

src/features/<feature>/views
  Larger composed views
```

Expected primitives over time:

- Button
- Input
- Textarea
- Select
- Combobox
- Checkbox
- RadioGroup
- Switch
- Label
- FormField
- Card
- Badge
- Alert
- Toast
- Dialog
- Drawer
- DropdownMenu
- Tooltip
- Popover
- Tabs
- Table
- Skeleton
- Avatar
- Separator
- EmptyState
- PageHeader
- StatCard

Rules:

- primitives must be accessible;
- variants must be centralized;
- feature components must not redefine primitive styling;
- do not create duplicate primitives under different names;
- keep public APIs small;
- prefer composition over giant prop-heavy components.

---

## 41. Z-Index Scale

```text
0   base
10  sticky content
20  header
30  sidebar overlays
40  dropdowns/popovers
50  drawers
60  dialogs
70  toasts
80  critical system overlays
```

Do not use arbitrary values such as `z-[9999]`.

---

## 42. Privacy and Security UX

### 42.1 Sensitive data

- Never display secret keys.
- Mask integration credentials.
- Never place service-role keys in UI.
- Do not log sensitive values.
- Do not show internal IDs to normal users unless necessary.

### 42.2 Permissions

When access is denied:

- explain that permission is missing;
- offer a safe next step;
- do not leak another tenant’s data or resource existence.

### 42.3 Destructive actions

Require confirmation for:

- deleting organization data;
- deleting staff;
- deleting services with linked bookings;
- disconnecting integrations;
- irreversible cancellation;
- removing members;
- resetting critical settings.

---

## 43. Performance UX

Requirements:

- avoid layout shift;
- reserve image dimensions;
- lazy-load noncritical content;
- prioritize above-the-fold content;
- avoid blocking the whole page for secondary data;
- use stable skeleton layouts;
- avoid loading large icon packs.

Interaction feedback should appear within roughly 100 ms. Show progress for operations longer than about 500 ms.

---

## 44. Illustration and Imagery

Recommended:

- real product screenshots;
- simple abstract line illustrations;
- subtle scheduling motifs;
- authentic business photography only when useful.

Avoid:

- generic AI robots;
- glowing brains;
- humanoid robots;
- stock call-center photos;
- random 3D blobs;
- gradient spheres;
- fake dashboards.

Images should have consistent radius, subtle border, high resolution, compression, and meaningful alt text.

---

## 45. Logo and Product Mark

Until a final identity exists:

- use a simple wordmark;
- use a restrained geometric mark if needed;
- avoid mascots;
- avoid gradients in the core logo;
- ensure it works at 20–24 px;
- ensure monochrome usability;
- do not redesign the logo page by page.

Temporary acceptable name:

```text
AI Booking Manager
```

---

## 46. Design Review Checklist

### Visual

- Does it use the token system?
- Are spacing and alignment consistent?
- Is there one clear primary action?
- Are colors restrained and semantic?
- Are typography levels correct?
- Are radius and shadows consistent?
- Does it feel like the same product?

### UX

- Is the next action obvious?
- Are loading, empty, success, and error states handled?
- Is copy specific?
- Are destructive actions safe?
- Is advanced complexity hidden until needed?
- Is the workflow practical for a business owner?

### Responsive

- Does it work at 320–375 px?
- Does it work at tablet width?
- Does it work at large desktop width?
- Are touch targets large enough?
- Are tables and calendars adapted rather than merely shrunk?

### Accessibility

- Is keyboard usage possible?
- Is focus visible?
- Are labels associated correctly?
- Is contrast sufficient?
- Are icons named?
- Is status understandable without color?

### Localization

- Are all strings localized?
- Does Kazakh text fit?
- Are date, time, currency, and phone formatting correct?
- Is `lang` correct?
- Are there hardcoded strings?

### Engineering

- Are shared primitives reused?
- Are design tokens used?
- Is duplicate CSS avoided?
- Are secrets protected?
- Does lint pass?
- Does typecheck pass?
- Does build pass?

---

## 47. Hard Rules

### 47.1 Visual consistency

- Never invent a new visual style for one page.
- Never mix unrelated design systems.
- Never use more than two strong accent colors on one screen.
- Never use gradients on standard buttons.
- Never use glassmorphism as the default style.
- Never use neumorphism.
- Never use glow effects.
- Never use heavy shadows.
- Never use random border radii.
- Never use emoji as interface icons.
- Never use decorative animation without purpose.
- Never use fake charts or fake metrics.
- Never present unfinished features as available.

### 47.2 Components

- Always reuse existing primitives.
- Add repeated primitives to the shared UI layer.
- Never duplicate button, input, card, badge, or dialog styling inside features.
- Never hardcode repeated colors or spacing values.
- Never create inaccessible custom controls when an accessible primitive exists.

### 47.3 Product UX

- Always handle loading, empty, error, and success states where relevant.
- Always make the primary action obvious.
- Always show clear status text.
- Always confirm destructive actions.
- Always preserve input after recoverable errors.
- Never expose raw technical errors.
- Never rely on color alone.
- Never block the entire app for a small background action.
- Never assume desktop-only use.

### 47.4 Localization

- Never hardcode user-facing copy in components.
- Never truncate important text without a way to read it.
- Never assume Russian strings are the longest.
- Always test Russian and Kazakh layouts.

### 47.5 Security

- Never render service-role or secret keys.
- Never show stack traces in production UI.
- Never trust client-provided identity.
- Never weaken authorization for convenience.
- Never show another tenant’s data.
- Never use mock data in production routes without explicit labeling.

---

## 48. Codex Instructions

Whenever Codex modifies UI, it must:

1. Read this file before making changes.
2. Inspect existing primitives and patterns.
3. Reuse current design tokens.
4. Preserve Russian and Kazakh localization.
5. Preserve business logic unless explicitly requested otherwise.
6. Avoid broad unrelated rewrites.
7. Implement responsive behavior.
8. Implement loading, empty, error, and success states.
9. Verify keyboard accessibility.
10. Run lint, typecheck, and build.
11. Report files changed.
12. Report any deviation from this document.
13. Stop if a design request conflicts with security or architecture.

Codex must not interpret “make it beautiful” as permission to:

- add gradients everywhere;
- add decorative animation;
- introduce a new UI library without approval;
- replace the entire component system;
- change product behavior;
- remove localization;
- expose unfinished features;
- rewrite stable backend code.

---

## 49. Initial Redesign Priority

Redesign in this order:

1. Global design tokens
2. Typography
3. Button and form primitives
4. Card, badge, alert, dialog, toast
5. App shell
6. Authentication
7. Dashboard overview
8. Landing page
9. Calendar
10. Booking detail
11. Client and service screens
12. AI manager
13. Public booking flow
14. Settings
15. Responsive polish

Do not redesign every screen in one uncontrolled change. Use small, reviewable stages.

---

## 50. Screen Acceptance Criteria

A screen is complete only when:

- hierarchy is clear;
- design tokens are followed;
- Russian and Kazakh both work;
- mobile, tablet, and desktop work;
- loading, empty, error, and success states are present where relevant;
- keyboard access works;
- sensitive data is protected;
- real product data structures are used;
- lint passes;
- typecheck passes;
- production build passes;
- it visually matches the rest of the product.

---

## 51. Final Standard

The final product must feel like one coherent system.

A user should never wonder:

- whether two buttons perform the same type of action;
- why one page uses different colors;
- why one form behaves differently;
- whether an action succeeded;
- whether a booking is final;
- how to return;
- which language is active;
- whether data is safe;
- whether a feature is real.

The interface should communicate calm control.

Precision, consistency, accessibility, and trust are more important than novelty.
