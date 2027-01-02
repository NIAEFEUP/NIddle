import { Calendar, Check, Clock, Layers, Package, X } from "lucide-react";
import type {
  RequestAction,
  RequestItem,
} from "@/components/admin/requests/request-types";
import type { DataTableFilterOption } from "@/components/data-table/data-table-filter";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Status = RequestItem["status"];

const chip = "gap-1.5 font-medium text-foreground/80";

const statusIcon: Record<Status, React.ReactNode> = {
  Pending: <Clock className="text-amber-500" />,
  Approved: <Check className="text-emerald-500" />,
  Rejected: <X className="text-destructive" />,
};

const actionStyle: Record<RequestAction, { label: string; dot: string }> = {
  Create: { label: "Create", dot: "bg-emerald-500" },
  "Update Existing": { label: "Update", dot: "bg-sky-500" },
  "Delete Existing": { label: "Delete", dot: "bg-destructive" },
};

export const requestStatusOptions: DataTableFilterOption[] = (
  ["Pending", "Approved", "Rejected"] as const
).map((status) => ({
  value: status,
  label: status,
  icon: <span className="flex [&>svg]:size-3">{statusIcon[status]}</span>,
}));

export const requestTypeOptions: DataTableFilterOption[] = [
  { value: "Event", label: "Event", icon: <Calendar className="size-3" /> },
  { value: "Service", label: "Service", icon: <Layers className="size-3" /> },
  { value: "Product", label: "Product", icon: <Package className="size-3" /> },
];

export const requestActionOptions: DataTableFilterOption[] = (
  Object.keys(actionStyle) as RequestAction[]
).map((action) => ({
  value: action,
  label: actionStyle[action].label,
  icon: (
    <span className={cn("size-1.5 rounded-full", actionStyle[action].dot)} />
  ),
}));

export function RequestStatusBadge({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(chip, "gap-1", className)}>
      {statusIcon[status]}
      {status}
    </Badge>
  );
}

export function RequestActionBadge({
  action,
  className,
}: {
  action: RequestAction;
  className?: string;
}) {
  const { label, dot } = actionStyle[action];
  return (
    <Badge variant="outline" className={cn(chip, className)}>
      <span className={cn("size-1.5 shrink-0 rounded-full", dot)} />
      {label}
    </Badge>
  );
}

export function RequestTypeBadge({
  type,
  className,
}: {
  type: RequestItem["type"];
  className?: string;
}) {
  return (
    <Badge variant="outline" className={cn(chip, "gap-1", className)}>
      {type === "Event" ? (
        <Calendar className="text-muted-foreground" />
      ) : type === "Product" ? (
        <Package className="text-muted-foreground" />
      ) : (
        <Layers className="text-muted-foreground" />
      )}
      {type}
    </Badge>
  );
}
