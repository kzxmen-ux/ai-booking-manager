import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <Skeleton className="h-6 w-28" />
      <Skeleton className="mt-4 h-10 w-72" />
      <Skeleton className="mt-3 h-6 w-full max-w-xl" />
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <Card className="grid gap-4 lg:col-span-8"><Skeleton className="h-11 w-11" /><Skeleton className="h-6 w-48" /></Card>
        <Card className="grid gap-4 lg:col-span-4"><Skeleton className="h-5 w-28" /><Skeleton className="h-6 w-full" /></Card>
      </div>
    </section>
  );
}
