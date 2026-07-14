import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function SignInLoading() {
  return (
    <section className="mx-auto w-full max-w-[28.75rem] px-4 py-12 sm:px-6 sm:py-16">
      <Skeleton className="h-5 w-36" />
      <Skeleton className="mt-4 h-10 w-72" />
      <Skeleton className="mt-4 h-6 w-full" />
      <Card className="mt-8 grid gap-5 p-6">
        <Skeleton className="h-11 w-44" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </Card>
    </section>
  );
}
