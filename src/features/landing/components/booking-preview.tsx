import { CalendarDays, CheckCircle2, MessageCircleMore } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { TranslationDictionary } from "@/i18n/locales/types";

interface BookingPreviewProps {
  preview: TranslationDictionary["landing"]["preview"];
}

export function BookingPreview({ preview }: Readonly<BookingPreviewProps>) {
  return (
    <Card className="overflow-hidden p-0 shadow-[var(--shadow-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-100)] text-[var(--color-primary-700)]">
            <CalendarDays aria-hidden="true" className="size-5" />
          </div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">{preview.title}</h2>
        </div>
        <Badge variant="neutral">{preview.scheduleTitle}</Badge>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="border-b border-[var(--border)] p-5 lg:border-b-0 lg:border-r">
          <div className="grid grid-cols-5 gap-1 text-center text-xs font-medium text-[var(--text-muted)]">
            {preview.weekdays.map((weekday) => (
              <span className="rounded-[var(--radius-sm)] py-2" key={weekday}>
                {weekday}
              </span>
            ))}
          </div>
          <div className="mt-4 grid gap-2">
            {preview.schedule.map((slot) => (
              <div className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] px-3 py-2.5" key={slot.time}>
                <span className="text-sm font-medium text-[var(--text-primary)]">{slot.time}</span>
                <span className="text-xs text-[var(--text-secondary)]">{slot.availability}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">{preview.bookingTitle}</h3>
            <Badge variant="success">{preview.status}</Badge>
          </div>
          <div className="mt-5 grid gap-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">{preview.customerName}</p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">{preview.serviceLabel}</dt>
                  <dd className="text-right font-medium text-[var(--text-primary)]">{preview.service}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">{preview.timeLabel}</dt>
                  <dd className="text-right font-medium text-[var(--text-primary)]">{preview.time}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">{preview.staffLabel}</dt>
                  <dd className="text-right font-medium text-[var(--text-primary)]">{preview.staff}</dd>
                </div>
                <div className="flex items-start justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">{preview.durationLabel}</dt>
                  <dd className="text-right font-medium text-[var(--text-primary)]">{preview.duration}</dd>
                </div>
              </dl>
            </div>
            <div className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--color-success-50)] p-3 text-sm leading-5 text-[var(--color-success-700)]">
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <p>{preview.systemMessage}</p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--surface-muted)] p-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <MessageCircleMore aria-hidden="true" className="size-4" />
                {preview.messageLabel}
              </div>
              <p className="mt-2 text-sm leading-5 text-[var(--text-primary)]">{preview.message}</p>
            </div>
            <p className="border-t border-[var(--border-subtle)] pt-4 text-xs leading-5 text-[var(--text-muted)]">{preview.reservationNote}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}
