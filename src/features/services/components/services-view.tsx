"use client";

import { Banknote, Clock3, Pencil, Plus, Power, Scissors } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import {
  createServiceAction,
  setServiceActiveAction,
  updateServiceAction,
} from "@/app/services/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Textarea } from "@/components/ui/textarea";
import { useLocale } from "@/i18n/locale-provider";
import type { TranslationDictionary } from "@/i18n/locales/types";
import type { BusinessSetupFailureKind } from "@/lib/business-setup/types";
import { formatKztPrice, getServiceTranslation } from "@/lib/services/presentation";
import type { Service, ServiceInput } from "@/lib/services/types";

interface ServicesViewProps {
  canManage: boolean;
  loadFailed: boolean;
  services: Service[];
}

type EditorState = { mode: "create" } | { mode: "edit"; service: Service } | null;
type Feedback = { kind: "error" | "success"; message: string } | null;

function getErrorMessage(
  kind: BusinessSetupFailureKind,
  translations: TranslationDictionary,
) {
  if (kind === "forbidden") return translations.businessSetup.errors.forbidden;
  if (kind === "invalid-input") return translations.businessSetup.errors.invalidInput;
  if (kind === "not-found") return translations.businessSetup.errors.notFound;
  if (kind === "conflict") return translations.businessSetup.errors.conflict;
  return translations.businessSetup.errors.unavailable;
}

function translationValue(service: Service | undefined, locale: "ru" | "kk") {
  return service?.translations.find((translation) => translation.locale === locale);
}

function ServiceForm({
  onCancel,
  onSaved,
  service,
}: Readonly<{
  onCancel: () => void;
  onSaved: (message: string) => void;
  service?: Service;
}>) {
  const { translations } = useLocale();
  const [nameRu, setNameRu] = useState(translationValue(service, "ru")?.name ?? "");
  const [nameKk, setNameKk] = useState(translationValue(service, "kk")?.name ?? "");
  const [descriptionRu, setDescriptionRu] = useState(
    translationValue(service, "ru")?.description ?? "",
  );
  const [descriptionKk, setDescriptionKk] = useState(
    translationValue(service, "kk")?.description ?? "",
  );
  const [duration, setDuration] = useState(String(service?.durationMinutes ?? 60));
  const [price, setPrice] = useState(String(service?.priceMinor ?? 0));
  const [isActive, setIsActive] = useState(service?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const durationValue = Number(duration);
    const priceValue = Number(price);

    if (!nameRu.trim() || nameRu.trim().length > 160) {
      nextErrors.nameRu = translations.services.validation.nameRu;
    }
    if (!nameKk.trim() || nameKk.trim().length > 160) {
      nextErrors.nameKk = translations.services.validation.nameKk;
    }
    if (!Number.isInteger(durationValue) || durationValue < 5 || durationValue > 720) {
      nextErrors.duration = translations.services.validation.duration;
    }
    if (!Number.isSafeInteger(priceValue) || priceValue < 0) {
      nextErrors.price = translations.services.validation.price;
    }

    setErrors(nextErrors);
    setFeedback(null);
    if (Object.keys(nextErrors).length > 0) return;

    const input: ServiceInput = {
      durationMinutes: durationValue,
      isActive,
      priceMinor: priceValue,
      translations: {
        kk: { description: descriptionKk.trim() || null, name: nameKk.trim() },
        ru: { description: descriptionRu.trim() || null, name: nameRu.trim() },
      },
    };

    setIsSubmitting(true);
    const result = service
      ? await updateServiceAction(service.id, input)
      : await createServiceAction(input);
    setIsSubmitting(false);

    if (result.kind !== "success") {
      setFeedback(getErrorMessage(result.kind, translations));
      return;
    }

    onSaved(
      service ? translations.services.successUpdated : translations.services.successCreated,
    );
  }

  return (
    <section
      aria-labelledby="service-editor-title"
      className="border-y border-[var(--border)] bg-[var(--surface-subtle)] py-6"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-xl font-semibold" id="service-editor-title">
          {service ? translations.services.editTitle : translations.services.createTitle}
        </h2>
        <form className="mt-6 grid gap-5" noValidate onSubmit={handleSubmit}>
          {feedback ? <Alert variant="error">{feedback}</Alert> : null}
          <div className="grid gap-5 md:grid-cols-2">
            <FormField error={errors.nameRu} htmlFor="service-name-ru" label={translations.services.nameRuLabel}>
              <Input
                aria-describedby={errors.nameRu ? "service-name-ru-error" : undefined}
                aria-invalid={Boolean(errors.nameRu)}
                id="service-name-ru"
                maxLength={160}
                onChange={(event) => setNameRu(event.target.value)}
                value={nameRu}
              />
            </FormField>
            <FormField error={errors.nameKk} htmlFor="service-name-kk" label={translations.services.nameKkLabel}>
              <Input
                aria-describedby={errors.nameKk ? "service-name-kk-error" : undefined}
                aria-invalid={Boolean(errors.nameKk)}
                id="service-name-kk"
                maxLength={160}
                onChange={(event) => setNameKk(event.target.value)}
                value={nameKk}
              />
            </FormField>
            <FormField htmlFor="service-description-ru" label={translations.services.descriptionRuLabel}>
              <Textarea id="service-description-ru" maxLength={2000} onChange={(event) => setDescriptionRu(event.target.value)} value={descriptionRu} />
            </FormField>
            <FormField htmlFor="service-description-kk" label={translations.services.descriptionKkLabel}>
              <Textarea id="service-description-kk" maxLength={2000} onChange={(event) => setDescriptionKk(event.target.value)} value={descriptionKk} />
            </FormField>
            <FormField error={errors.duration} htmlFor="service-duration" label={translations.services.durationLabel}>
              <Input
                aria-describedby={errors.duration ? "service-duration-error" : undefined}
                aria-invalid={Boolean(errors.duration)}
                id="service-duration"
                inputMode="numeric"
                max={720}
                min={5}
                onChange={(event) => setDuration(event.target.value)}
                step={1}
                type="number"
                value={duration}
              />
            </FormField>
            <FormField error={errors.price} htmlFor="service-price" label={translations.services.priceLabel}>
              <Input
                aria-describedby={errors.price ? "service-price-error" : undefined}
                aria-invalid={Boolean(errors.price)}
                id="service-price"
                inputMode="numeric"
                min={0}
                onChange={(event) => setPrice(event.target.value)}
                step={1}
                type="number"
                value={price}
              />
            </FormField>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input checked={isActive} className="size-5 accent-[var(--color-primary-600)]" onChange={(event) => setIsActive(event.target.checked)} type="checkbox" />
            {translations.services.activeLabel}
          </label>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button className="min-h-11" disabled={isSubmitting} onClick={onCancel} variant="outline">
              {translations.businessSetup.actions.cancel}
            </Button>
            <Button className="min-h-11" loading={isSubmitting} type="submit">
              {translations.businessSetup.actions.save}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

export function ServicesView({ canManage, loadFailed, services }: Readonly<ServicesViewProps>) {
  const router = useRouter();
  const { locale, translations } = useLocale();
  const [editor, setEditor] = useState<EditorState>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  function handleSaved(message: string) {
    setFeedback({ kind: "success", message });
    setEditor(null);
    router.refresh();
  }

  async function changeActive(service: Service, isActive: boolean) {
    setPendingId(service.id);
    setFeedback(null);
    const result = await setServiceActiveAction(service.id, isActive);
    setPendingId(null);
    setConfirmingId(null);

    if (result.kind !== "success") {
      setFeedback({ kind: "error", message: getErrorMessage(result.kind, translations) });
      return;
    }

    setFeedback({
      kind: "success",
      message: isActive
        ? translations.services.successActivated
        : translations.services.successDeactivated,
    });
    router.refresh();
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <PageHeader
          action={canManage ? (
            <Button className="min-h-11 w-full sm:w-auto" onClick={() => setEditor({ mode: "create" })}>
              <Plus aria-hidden="true" className="size-4" />
              {translations.services.addAction}
            </Button>
          ) : undefined}
          description={translations.services.description}
          title={translations.services.title}
        />

        <div aria-live="polite" className="mt-6">
          {feedback ? <Alert variant={feedback.kind}>{feedback.message}</Alert> : null}
          {!canManage && !loadFailed ? <Alert variant="info">{translations.businessSetup.readOnly}</Alert> : null}
          {loadFailed ? <Alert variant="error">{translations.businessSetup.errors.unavailable}</Alert> : null}
        </div>
      </section>

      {editor ? (
        <ServiceForm
          key={editor.mode === "edit" ? editor.service.id : "create"}
          onCancel={() => setEditor(null)}
          onSaved={handleSaved}
          service={editor.mode === "edit" ? editor.service : undefined}
        />
      ) : null}

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        {!loadFailed && services.length === 0 ? (
          <EmptyState
            action={canManage ? (
              <Button className="min-h-11" onClick={() => setEditor({ mode: "create" })}>
                {translations.services.addAction}
              </Button>
            ) : undefined}
            description={translations.services.emptyDescription}
            icon={<Scissors aria-hidden="true" className="size-6" />}
            title={translations.services.emptyTitle}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {services.map((service) => {
              const localized = getServiceTranslation(service, locale);
              const isConfirming = confirmingId === service.id;

              return (
                <Card className="flex min-h-56 flex-col" key={service.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="break-words text-lg font-semibold">{localized?.name}</h2>
                      {localized?.description ? <p className="mt-2 line-clamp-3 text-sm leading-6 text-[var(--text-secondary)]">{localized.description}</p> : null}
                    </div>
                    <Badge variant={service.isActive ? "success" : "neutral"}>
                      {service.isActive ? translations.businessSetup.status.active : translations.businessSetup.status.inactive}
                    </Badge>
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[var(--border)] pt-5 text-sm">
                    <div>
                      <dt className="flex items-center gap-2 text-[var(--text-muted)]"><Clock3 aria-hidden="true" className="size-4" />{translations.services.durationLabel}</dt>
                      <dd className="mt-1 font-medium">{service.durationMinutes} {translations.services.durationUnit}</dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-2 text-[var(--text-muted)]"><Banknote aria-hidden="true" className="size-4" />{translations.services.priceLabel}</dt>
                      <dd className="mt-1 font-medium">{formatKztPrice(service.priceMinor, locale)}</dd>
                    </div>
                  </dl>
                  {canManage ? (
                    <div className="mt-auto pt-5">
                      {isConfirming ? (
                        <Alert variant="warning">
                          <div className="grid gap-3">
                            <span>{translations.businessSetup.actions.confirmDeactivate}</span>
                            <div className="flex flex-wrap gap-2">
                              <Button className="min-h-11" loading={pendingId === service.id} onClick={() => changeActive(service, false)} size="sm" variant="destructive">{translations.businessSetup.actions.confirmDeactivate}</Button>
                              <Button className="min-h-11" onClick={() => setConfirmingId(null)} size="sm" variant="outline">{translations.businessSetup.actions.cancel}</Button>
                            </div>
                          </div>
                        </Alert>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button className="min-h-11" onClick={() => setEditor({ mode: "edit", service })} size="sm" variant="outline"><Pencil aria-hidden="true" className="size-4" />{translations.businessSetup.actions.edit}</Button>
                          <Button className="min-h-11" loading={pendingId === service.id} onClick={() => service.isActive ? setConfirmingId(service.id) : changeActive(service, true)} size="sm" variant={service.isActive ? "ghost" : "secondary"}><Power aria-hidden="true" className="size-4" />{service.isActive ? translations.businessSetup.actions.deactivate : translations.businessSetup.actions.activate}</Button>
                        </div>
                      )}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
