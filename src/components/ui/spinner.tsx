import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

export function Spinner({ className, size = "md", ...props }: Readonly<React.ComponentProps<typeof LoaderCircle> & { size?: "sm" | "md" }>) {
  return (
    <LoaderCircle
      className={cn("animate-spin", size === "sm" ? "size-4" : "size-5", className)}
      focusable="false"
      {...props}
    />
  );
}
