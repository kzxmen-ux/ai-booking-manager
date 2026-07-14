# UI Audit

## Scope

This audit compares the implemented landing page, authentication screens,
dashboard placeholder, app shell, navigation, and localized UI against
`docs/DESIGN_SYSTEM.md`. It describes the state before the shared design
foundation and screen redesign.

## Current Visual Direction

The application uses a light, restrained SaaS direction: a pale page
background, white bordered panels, a teal accent, and an uncomplicated header.
The basic hierarchy is clear, but it is still a scaffold rather than a coherent
product system. Styles are primarily embedded as Tailwind class strings in
individual screens, with a small set of global button classes.

## Critical

No critical visual or accessibility defect was found in the currently limited
screens. The dashboard server-side authorization remains outside this audit and
must be preserved during the redesign.

## High

### No shared component system

Buttons, inputs, cards, error messages, and page headings are styled locally.
This conflicts with the required reuse-first component architecture and will
cause visual drift as product screens are added.

**Impact:** High. Repeated patterns will diverge quickly and require costly
refactoring.

**Remediation:** Introduce focused shared primitives for the implemented
screens: Button, Input, Label, FormField, Card, Badge, Alert, Spinner,
Skeleton, EmptyState, and PageHeader.

### Design tokens do not match the active specification

The current global CSS uses an unstructured teal palette, `Arial`, and a small
set of tokens. It lacks the specified primary, neutral, semantic, spacing,
radius, typography, motion, and focus token families.

**Impact:** High. The visual language conflicts with the approved indigo-based
system and cannot scale consistently.

**Remediation:** Replace the minimal token layer with semantic CSS variables
and use those variables through shared component classes.

### Header exposes unfinished navigation as active product navigation

The header offers dashboard access before the dashboard is a complete product
workspace. It also has no selected navigation state and becomes crowded on
narrow screens.

**Impact:** High. It makes unfinished functionality appear more complete than
it is and weakens orientation.

**Remediation:** Keep only real routes, identify the current route, and use a
responsive navigation pattern that preserves the locale control.

## Medium

### Inconsistent components and geometry

- Buttons use 44 px height while the specification defines 40 px as the
  product default and 48 px for authentication.
- Panels use square corners in some places and 6 px radii in controls; cards
  do not use the approved 12–16 px radius.
- Shadows, borders, colors, and spacing are declared as local style strings.
- Error text uses a hardcoded Tailwind red class instead of the semantic danger
  token.

**Impact:** Medium. The product looks assembled rather than designed as one
system.

**Remediation:** Centralize variants and dimensions in primitives backed by
tokens.

### Authentication form lacks complete field anatomy

The form uses labels correctly but has no reusable helper/error association,
no password visibility control, and no field-level validation message area.
Its tab buttons use ARIA roles without associated tab panels.

**Impact:** Medium. Keyboard and assistive-technology expectations are only
partially met.

**Remediation:** Use semantic mode-selection buttons, FormField IDs and
`aria-describedby`, a safe password visibility control, and a form-level Alert.

### States are incomplete

The authentication screen has basic submit and provider-error states, but no
spinner. The dashboard has only placeholder text, not an intentional empty
state. No route loading skeletons exist.

**Impact:** Medium. Feedback is weak during delays and first-time setup.

**Remediation:** Use Spinner in loading buttons, Alert for configuration and
errors, EmptyState for dashboard setup, and route-level skeletons.

## Low

### Typography and copy presentation

The heading scale is broadly legible, but it uses Arial instead of the approved
system stack, varies between 20–48 px without named reuse, and the landing copy
contains a secondary dashboard CTA although the design system calls for one
primary action per section.

**Impact:** Low. This is visible polish rather than a workflow blocker.

**Remediation:** Apply the defined type scale and maintain one primary CTA.

## Accessibility

- Existing labels are associated through wrapping, and focus styles exist, but
  focus tokens are not consistent across controls.
- The locale selector has an accessible name; navigation uses the product name
  as its label instead of a navigation-specific localized label.
- Button loading state has no programmatic busy indication or spinner.
- Errors use a live role but use color as their principal visual cue.
- Auth mode controls should not claim tab semantics without tab panel wiring.

## Responsive Review

- Header navigation is a single horizontal row and may crowd or wrap
  unpredictably at 320 px with Kazakh labels.
- The landing two-column grid changes at desktop, but the header does not have
  a mobile navigation strategy.
- Auth fields have usable width but rely on fixed card and text assumptions.
- Current cards and button labels generally wrap, but no explicit safeguards
  exist for longer Kazakh text.

## Localization Risks

- Current strings are centralized, which is correct.
- Several header, tab, and button layouts assume short labels and do not use
  robust wrapping or minimum-width rules.
- The document language updates dynamically, but visual verification at both
  locales is still required.

## Reuse And Duplication

- Repeated page heading, bordered panel, button, input, focus-ring, and alert
  class strings appear across screens.
- `button-primary` and `button-secondary` are global classes rather than typed
  reusable primitives.

## Already Aligned

- User-facing copy is centralized in Russian and Kazakh dictionaries.
- The light background, subtle borders, and restrained motion direction are a
  sound starting point.
- Authentication errors are mapped to safe UI messages instead of raw Supabase
  errors.
- The dashboard verifies identity on the server; this must not change.

## Staged Redesign Plan

1. Establish semantic CSS tokens and typography in global CSS.
2. Add only the shared primitives used by the three existing screens.
3. Update header and page shell for responsive, route-aware navigation.
4. Redesign the authentication form while preserving its existing Supabase
   calls and state transitions.
5. Redesign landing and dashboard placeholder with honest implementation
   status, explicit empty/configuration states, and no fabricated data.
6. Verify Russian and Kazakh layout at 320, 375, 768, 1024, and 1440 px,
   keyboard focus, reduced motion, lint, TypeScript, and production build.
