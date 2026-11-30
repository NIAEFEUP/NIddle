import { CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ServiceStatus } from "@/hooks/use-association-services";

const STATUS_CONFIG: Record<
  ServiceStatus,
  {
    colorClass: string;
    icon: "active" | "pending";
  }
> = {
  Active: {
    colorClass:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    icon: "active",
  },
  "Pending Creation": {
    colorClass:
      "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: "pending",
  },
  "Pending Update": {
    colorClass:
      "border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400",
    icon: "pending",
  },
  "Pending Deletion": {
    colorClass:
      "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    icon: "pending",
  },
};

export function ServiceStatusBadge({ status }: { status: ServiceStatus }) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon === "active" ? CheckCircle2 : Clock;

  return (
    <Badge variant="outline" className={`${config.colorClass}`}>
      <Icon className="size-3" />
      {status}
    </Badge>
  );
}
