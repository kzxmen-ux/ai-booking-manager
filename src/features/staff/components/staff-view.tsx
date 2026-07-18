"use client";

import {
  BriefcaseBusiness,
  Pencil,
  Phone,
  Plus,
  Power,
  UserRound,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import {
  assignServiceAction,
  createStaffMemberAction,
  removeServiceAction,
  setStaffMemberActiveAction,
  type StaffFormInput,
  updateStaffMemberAction,
} from "@/app/staff/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { useLocale } from "@/i18n/locale-provider";
import type { TranslationDictionary } from "@/i18n/locales/types";
import type { BusinessSetupFailureKind } from "@/lib/business-setup/types";
import { getServiceTranslation } from "@/lib/services/presentation";
import type { Service } from "@/lib/services/types";
import type { StaffMember } from "@/lib/staff/types";

interface StaffViewProps {
  assignedServices: Record<string, Service[]>;
  canManage: boolean;
  loadFailed: boolean;
  services: Service[];
  staff: StaffMember[];
}

type EditorState = { mode: "create" } | { member: StaffMember; mode: "edit" } | null;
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

function isValidPhone(value: string) {
  if (!value.trim()) return true;
  if (!/^[+\d\s()-]+$/.test(value.trim())) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length === 11 && (digits.startsWith("7") || digits.startsWith("8"));
}

function StaffForm({
  member,
  onCancel,
  onSaved,
}: Readonly<{
  member?: StaffMember;
  onCancel: () => void;
  onSaved: (message: string) => void;
}>) {
  const { translations } = useLocale();
  const [displayName, setDisplayName] = useState(member?.displayName ?? "");
  const [roleTitle, setRoleTitle] = useState(member?.roleTitle ?? "");
  const [phone, setPhone] = useState(member?.phone ?? "");
  const [isActive, setIsActive] = useState(member?.isActive ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!displayName.trim() || displayName.trim().length > 120) {
      nextErrors.displayName = translations.staff.validation.displayName;
    }
    if (roleTitle.trim().length > 120) {
      nextErrors.roleTitle = translations.staff.validation.roleTitle;
    }
    if (!isValidPhone(phone)) nextErrors.phone = translations.staff.validation.phone;

    setErrors(nextErrors);
    setFeedback(null);
    if (Object.keys(nextErrors).length > 0) return;

    const input: StaffFormInput = {
      displayName: displayName.trim(),
      isActive,
      phone: phone.trim() || null,
      roleTitle: roleTitle.trim() || null,
    };

    setIsSubmitting(true);
    const result = member
      ? await updateStaffMemberAction(member.id, input)
      : await createStaffMemberAction(input);
    setIsSubmitting(false);

    if (result.kind !== "success") {
      setFeedback(getErrorMessage(result.kind, translations));
      return;
    }

    onSaved(member ? translations.staff.successUpdated : translations.staff.successCreated);
  }

  return (
    <section
      aria-labelledby="staff-editor-title"
      className="border-y border-[var(--border)] bg-[var(--surface-subtle)] py-6"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-xl font-semibold" id="staff-editor-title">
          {member ? translations.staff.editTitle : translations.staff.createTitle}
        </h2>
        <form className="mt-6 grid gap-5" noValidate onSubmit={handleSubmit}>
          {feedback ? <Alert variant="error">{feedback}</Alert> : null}
          <div className="grid gap-5 md:grid-cols-2">
            <FormField
              error={errors.displayName}
              htmlFor="staff-display-name"
              label={translations.staff.displayNameLabel}
            >
              <Input
                aria-invalid={Boolean(errors.displayName)}
                aria-describedby={errors.displayName ? "staff-display-name-error" : undefined}
                id="staff-display-name"
                maxLength={120}
                onChange={(event) => setDisplayName(event.target.value)}
                value={displayName}
              />
            </FormField>
            <FormField
              error={errors.roleTitle}
              htmlFor="staff-role-title"
              label={translations.staff.roleTitleLabel}
            >
              <Input
                aria-describedby={errors.roleTitle ? "staff-role-title-error" : undefined}
                aria-invalid={Boolean(errors.roleTitle)}
                id="staff-role-title"
                maxLength={120}
                onChange={(event) => setRoleTitle(event.target.value)}
                value={roleTitle}
              />
            </FormField>
            <FormField
              error={errors.phone}
              htmlFor="staff-phone"
              label={translations.staff.phoneLabel}
            >
              <Input
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "staff-phone-error" : undefined}
                autoComplete="tel"
                id="staff-phone"
                inputMode="tel"
                onChange={(event) => setPhone(event.target.value)}
                placeholder="+7 700 000 00 00"
                value={phone}
              />
            </FormField>
          </div>
          {!member ? (
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
              <input
                checked={isActive}
                className="size-5 accent-[var(--color-primary-600)]"
                onChange={(event) => setIsActive(event.target.checked)}
                type="checkbox"
              />
              {translations.staff.activeLabel}
            </label>
          ) : null}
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

export function StaffView({
  assignedServices,
  canManage,
  loadFailed,
  services,
  staff,
}: Readonly<StaffViewProps>) {
  const router = useRouter();
  const { locale, translations } = useLocale();
  const [editor, setEditor] = useState<EditorState>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [selectedServices, setSelectedServices] = useState<Record<string, string>>({});

  function finish(message: string) {
    setFeedback({ kind: "success", message });
    setEditor(null);
    router.refresh();
  }

  async function changeActive(member: StaffMember, isActive: boolean) {
    setPendingKey(member.id);
    setFeedback(null);
    const result = await setStaffMemberActiveAction(member.id, isActive);
    setPendingKey(null);
    setConfirmingId(null);

    if (result.kind !== "success") {
      setFeedback({ kind: "error", message: getErrorMessage(result.kind, translations) });
      return;
    }

    finish(
      isActive ? translations.staff.successActivated : translations.staff.successDeactivated,
    );
  }

  async function assign(member: StaffMember) {
    const serviceId = selectedServices[member.id];
    if (!serviceId) {
      setFeedback({ kind: "error", message: translations.staff.validation.service });
      return;
    }

    const key = `${member.id}:${serviceId}`;
    setPendingKey(key);
    setFeedback(null);
    const result = await assignServiceAction(member.id, serviceId);
    setPendingKey(null);

    if (result.kind !== "success") {
      setFeedback({ kind: "error", message: getErrorMessage(result.kind, translations) });
      return;
    }

    setSelectedServices((current) => ({ ...current, [member.id]: "" }));
    finish(translations.staff.successAssigned);
  }

  async function remove(member: StaffMember, service: Service) {
    const key = `${member.id}:${service.id}`;
    setPendingKey(key);
    setFeedback(null);
    const result = await removeServiceAction(member.id, service.id);
    setPendingKey(null);

    if (result.kind !== "success") {
      setFeedback({ kind: "error", message: getErrorMessage(result.kind, translations) });
      return;
    }

    finish(translations.staff.successRemoved);
  }

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <PageHeader
          action={
            canManage ? (
              <Button className="min-h-11 w-full sm:w-auto" onClick={() => setEditor({ mode: "create" })}>
                <Plus aria-hidden="true" className="size-4" />
                {translations.staff.addAction}
              </Button>
            ) : undefined
          }
          description={translations.staff.description}
          title={translations.staff.title}
        />
        <div aria-live="polite" className="mt-6 grid gap-3">
          {feedback ? <Alert variant={feedback.kind}>{feedback.message}</Alert> : null}
          {!canManage && !loadFailed ? (
            <Alert variant="info">{translations.businessSetup.readOnly}</Alert>
          ) : null}
          {loadFailed ? (
            <Alert variant="error">{translations.businessSetup.errors.unavailable}</Alert>
          ) : null}
        </div>
      </section>

      {editor ? (
        <StaffForm
          key={editor.mode === "edit" ? editor.member.id : "create"}
          member={editor.mode === "edit" ? editor.member : undefined}
          onCancel={() => setEditor(null)}
          onSaved={finish}
        />
      ) : null}

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        {!loadFailed && staff.length === 0 ? (
          <EmptyState
            action={
              canManage ? (
                <Button className="min-h-11" onClick={() => setEditor({ mode: "create" })}>
                  {translations.staff.addAction}
                </Button>
              ) : undefined
            }
            description={translations.staff.emptyDescription}
            icon={<UserRound aria-hidden="true" className="size-6" />}
            title={translations.staff.emptyTitle}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {staff.map((member) => {
              const assigned = assignedServices[member.id] ?? [];
              const assignedIds = new Set(assigned.map((service) => service.id));
              const available = services.filter(
                (service) => service.isActive && !assignedIds.has(service.id),
              );
              const isConfirming = confirmingId === member.id;

              return (
                <Card className="flex flex-col" key={member.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="break-words text-lg font-semibold">{member.displayName}</h2>
                      {member.roleTitle ? (
                        <p className="mt-2 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                          <BriefcaseBusiness aria-hidden="true" className="size-4 shrink-0" />
                          <span className="break-words">{member.roleTitle}</span>
                        </p>
                      ) : null}
                      {member.phone ? (
                        <p className="mt-2 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                          <Phone aria-hidden="true" className="size-4 shrink-0" />
                          {member.phone}
                        </p>
                      ) : null}
                    </div>
                    <Badge variant={member.isActive ? "success" : "neutral"}>
                      {member.isActive
                        ? translations.businessSetup.status.active
                        : translations.businessSetup.status.inactive}
                    </Badge>
                  </div>

                  <div className="mt-5 border-t border-[var(--border)] pt-5">
                    <h3 className="text-sm font-semibold">{translations.staff.assignedServices}</h3>
                    {assigned.length === 0 ? (
                      <p className="mt-2 text-sm text-[var(--text-muted)]">
                        {translations.staff.assignmentEmpty}
                      </p>
                    ) : (
                      <ul className="mt-3 grid gap-2">
                        {assigned.map((service) => (
                          <li
                            className="flex min-h-11 items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-3 py-2 text-sm"
                            key={service.id}
                          >
                            <span className="break-words">
                              {getServiceTranslation(service, locale)?.name}
                            </span>
                            {canManage ? (
                              <Button
                                aria-label={`${translations.staff.unassignAction}: ${getServiceTranslation(service, locale)?.name}`}
                                loading={pendingKey === `${member.id}:${service.id}`}
                                onClick={() => remove(member, service)}
                                size="icon"
                                title={translations.staff.unassignAction}
                                variant="ghost"
                              >
                                <X aria-hidden="true" className="size-4" />
                              </Button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {canManage ? (
                    <div className="mt-5 grid gap-4 border-t border-[var(--border)] pt-5">
                      {available.length > 0 ? (
                        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                          <FormField
                            htmlFor={`staff-service-${member.id}`}
                            label={translations.staff.assignmentLabel}
                          >
                            <Select
                              id={`staff-service-${member.id}`}
                              onChange={(event) =>
                                setSelectedServices((current) => ({
                                  ...current,
                                  [member.id]: event.target.value,
                                }))
                              }
                              value={selectedServices[member.id] ?? ""}
                            >
                              <option value="">{translations.staff.assignmentPlaceholder}</option>
                              {available.map((service) => (
                                <option key={service.id} value={service.id}>
                                  {getServiceTranslation(service, locale)?.name}
                                </option>
                              ))}
                            </Select>
                          </FormField>
                          <Button
                            className="min-h-11"
                            loading={pendingKey === `${member.id}:${selectedServices[member.id]}`}
                            onClick={() => assign(member)}
                            variant="secondary"
                          >
                            <Plus aria-hidden="true" className="size-4" />
                            {translations.businessSetup.actions.add}
                          </Button>
                        </div>
                      ) : null}

                      {isConfirming ? (
                        <Alert variant="warning">
                          <div className="grid gap-3">
                            <span>{translations.businessSetup.actions.confirmDeactivate}</span>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                className="min-h-11"
                                loading={pendingKey === member.id}
                                onClick={() => changeActive(member, false)}
                                size="sm"
                                variant="destructive"
                              >
                                {translations.businessSetup.actions.deactivate}
                              </Button>
                              <Button
                                className="min-h-11"
                                onClick={() => setConfirmingId(null)}
                                size="sm"
                                variant="outline"
                              >
                                {translations.businessSetup.actions.cancel}
                              </Button>
                            </div>
                          </div>
                        </Alert>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            className="min-h-11"
                            onClick={() => setEditor({ member, mode: "edit" })}
                            size="sm"
                            variant="outline"
                          >
                            <Pencil aria-hidden="true" className="size-4" />
                            {translations.businessSetup.actions.edit}
                          </Button>
                          <Button
                            className="min-h-11"
                            loading={pendingKey === member.id}
                            onClick={() =>
                              member.isActive
                                ? setConfirmingId(member.id)
                                : changeActive(member, true)
                            }
                            size="sm"
                            variant={member.isActive ? "ghost" : "secondary"}
                          >
                            <Power aria-hidden="true" className="size-4" />
                            {member.isActive
                              ? translations.businessSetup.actions.deactivate
                              : translations.businessSetup.actions.activate}
                          </Button>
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
