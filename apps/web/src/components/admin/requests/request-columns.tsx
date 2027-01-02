import type { ColumnDef } from "@tanstack/react-table";
import { Check, Eye, Trash2, X } from "lucide-react";
import {
  RequestActionBadge,
  RequestStatusBadge,
} from "@/components/admin/requests/request-badges";
import {
  getRequestSubtitle,
  getRequestTitle,
  type RequestItem,
} from "@/components/admin/requests/request-types";
import { InitialsAvatar } from "@/components/common/initials-avatar";
import {
  DataTableSortableHeader,
  getSelectColumn,
} from "@/components/data-table/data-table-column-helpers";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getInitials } from "@/lib/utils";

export const requestColumnLabels: Record<string, string> = {
  title: "Resource",
  action: "Action",
  requestedBy: "Requested by",
  status: "Status",
  createdAt: "Submitted",
};

export interface GetRequestColumnsProps {
  onViewDetails: (request: RequestItem) => void;
  onApprove?: (request: RequestItem) => void;
  onReject?: (request: RequestItem) => void;
  onDelete: (request: RequestItem) => void;
  /** Hides the delete button for requests it returns false for. */
  canDelete?: (request: RequestItem) => boolean;
}

export function getRequestColumns({
  onViewDetails,
  onApprove,
  onReject,
  onDelete,
  canDelete = () => true,
}: GetRequestColumnsProps): ColumnDef<RequestItem>[] {
  return [
    getSelectColumn<RequestItem>(),
    {
      id: "title",
      accessorFn: (row) => getRequestTitle(row),
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Resource" />
      ),
      cell: ({ row }) => {
        const title = getRequestTitle(row.original);
        const subtitle = getRequestSubtitle(row.original);

        return (
          <button
            type="button"
            className="flex flex-col items-start font-medium text-foreground text-sm py-1.5 cursor-pointer group text-left"
            onClick={() => onViewDetails(row.original)}
          >
            <span className="font-medium group-hover:text-primary transition-colors">
              {title}
            </span>
            {subtitle && (
              <span className="text-xs text-muted-foreground font-normal">
                {subtitle}
              </span>
            )}
          </button>
        );
      },
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        if (Array.isArray(filterValue)) {
          if (filterValue.length === 0 || filterValue.includes("all"))
            return true;
          return filterValue.includes(row.original.type);
        }
        return row.original.type === filterValue;
      },
    },
    {
      accessorKey: "action",
      header: "Action",
      cell: ({ row }) => {
        return (
          <RequestActionBadge
            action={row.original.action}
            className="text-[11px]"
          />
        );
      },
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        if (Array.isArray(filterValue)) {
          if (filterValue.length === 0 || filterValue.includes("all"))
            return true;
          return filterValue.includes(row.original.action);
        }
        return row.original.action === filterValue;
      },
    },
    {
      id: "requestedBy",
      accessorFn: (row) => row.requestedBy?.name || "System",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Requested by" />
      ),
      cell: ({ row }) => {
        const user = row.original.requestedBy;
        const assoc = row.original.targetAssociation;
        const userName = user?.name || "System";
        const assocLabel = assoc?.acronym || assoc?.name;
        const initials = getInitials(userName, "U");

        return (
          <div className="flex items-center gap-2">
            <InitialsAvatar initials={initials} size="sm" />
            <div className="flex flex-col">
              <span className="text-xs font-medium text-foreground">
                {userName}
              </span>
              {assocLabel && (
                <span className="text-[10px] text-muted-foreground">
                  on behalf of {assocLabel}
                </span>
              )}
            </div>
          </div>
        );
      },
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        const assocId = row.original.targetAssociation?.id;
        if (!assocId) return false;
        if (Array.isArray(filterValue)) {
          if (filterValue.length === 0 || filterValue.includes("all"))
            return true;
          return filterValue.includes(String(assocId));
        }
        return String(assocId) === String(filterValue);
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <RequestStatusBadge
          status={row.original.status}
          className="text-[11px]"
        />
      ),
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        if (Array.isArray(filterValue)) {
          if (filterValue.length === 0 || filterValue.includes("all"))
            return true;
          return filterValue.includes(row.original.status);
        }
        return row.original.status === filterValue;
      },
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Submitted" />
      ),
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        const isValid = !Number.isNaN(date.getTime());
        if (!isValid)
          return <span className="text-xs text-muted-foreground">Unknown</span>;

        return (
          <span className="text-xs text-muted-foreground">
            {date.toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const req = row.original;
        const isPending = req.status === "Pending";

        return (
          <div className="flex items-center justify-end gap-1">
            {/* Quick approve */}
            {isPending && onApprove && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-xs"
                      className="h-7 w-7 text-muted-foreground hover:text-foreground"
                      onClick={() => onApprove(req)}
                      aria-label="Approve request"
                    >
                      <Check className="size-3" />
                    </Button>
                  }
                />
                <TooltipContent side="top">Approve request</TooltipContent>
              </Tooltip>
            )}

            {/* Quick reject */}
            {isPending && onReject && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-xs"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => onReject(req)}
                      aria-label="Reject request"
                    >
                      <X className="size-3" />
                    </Button>
                  }
                />
                <TooltipContent side="top">Reject request</TooltipContent>
              </Tooltip>
            )}

            {/* View Details */}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-xs"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                    onClick={() => onViewDetails(req)}
                    aria-label="View details"
                  >
                    <Eye className="size-3" />
                  </Button>
                }
              />
              <TooltipContent side="top">
                View full details & diff
              </TooltipContent>
            </Tooltip>

            {/* Delete request */}
            {canDelete(req) && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      variant="outline"
                      size="icon-xs"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => onDelete(req)}
                      aria-label="Delete request"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  }
                />
                <TooltipContent side="top">
                  Delete request record
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        );
      },
      enableSorting: false,
      enableHiding: false,
    },
  ];
}
