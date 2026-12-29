import { Check, Eye, Trash2, X } from "lucide-react";
import {
  RequestActionBadge,
  RequestStatusBadge,
  RequestTypeBadge,
} from "@/components/admin/requests/request-badges";
import {
  getRequestTitle,
  type RequestItem,
} from "@/components/admin/requests/request-types";
import { InitialsAvatar } from "@/components/common/initials-avatar";
import { GridCard } from "@/components/data-table/grid-card";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";

export interface RequestGridCardProps {
  request: RequestItem;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  onViewDetails: (request: RequestItem) => void;
  onApprove?: (request: RequestItem) => void;
  onReject?: (request: RequestItem) => void;
  onDelete: (request: RequestItem) => void;
  /** Hides the delete button for requests it returns false for. */
  canDelete?: (request: RequestItem) => boolean;
}

export function RequestGridCard({
  request,
  isSelected = false,
  onSelectChange,
  onViewDetails,
  onApprove,
  onReject,
  onDelete,
  canDelete = () => true,
}: RequestGridCardProps) {
  const title = getRequestTitle(request);
  const initials = getInitials(title, "R");

  const assocName =
    request.targetAssociation?.acronym || request.targetAssociation?.name;
  const requesterName = request.requestedBy?.name || "System";
  const canReview =
    request.status === "Pending" && Boolean(onApprove || onReject);

  const createdDate = new Date(request.createdAt).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric", year: "numeric" },
  );

  return (
    <GridCard
      avatar={<InitialsAvatar initials={initials} size="md" />}
      title={title}
      isSelected={isSelected}
      onSelectChange={onSelectChange}
      badge={
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <RequestTypeBadge type={request.type} className="h-5 text-[10px]" />
          <RequestActionBadge
            action={request.action}
            className="h-5 text-[10px]"
          />
        </div>
      }
      actions={
        <div className="flex w-full items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs gap-1"
            onClick={() => onViewDetails(request)}
          >
            <Eye className="size-3" />
            Details
          </Button>

          {canReview ? (
            <>
              {onReject && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 flex-1 text-xs gap-1"
                  onClick={() => onReject(request)}
                >
                  <X className="size-3" />
                  Reject
                </Button>
              )}
              {onApprove && (
                <Button
                  size="sm"
                  className="h-8 flex-1 text-xs gap-1"
                  onClick={() => onApprove(request)}
                >
                  <Check className="size-3" />
                  Approve
                </Button>
              )}
            </>
          ) : (
            canDelete(request) && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive"
                onClick={() => onDelete(request)}
                aria-label="Delete request record"
                title="Delete request record"
              >
                <Trash2 className="size-3" />
              </Button>
            )
          )}
        </div>
      }
    >
      <div className="flex justify-between items-center">
        <span className="text-muted-foreground">Status</span>
        <RequestStatusBadge
          status={request.status}
          className="h-5 text-[10px]"
        />
      </div>

      {assocName && (
        <div className="flex justify-between items-center">
          <span className="text-muted-foreground">Association</span>
          <span className="font-medium text-foreground">{assocName}</span>
        </div>
      )}

      <div className="flex justify-between items-center">
        <span className="text-muted-foreground">Requester</span>
        <span className="font-medium text-foreground">{requesterName}</span>
      </div>

      <div className="flex justify-between items-center">
        <span className="text-muted-foreground">Submitted</span>
        <span className="text-muted-foreground">{createdDate}</span>
      </div>

      {request.status === "Rejected" && request.rejectionReason && (
        <div className="mt-1 rounded-md bg-muted/50 p-2 text-[11px]">
          <p className="font-medium text-foreground mb-0.5">Rejection reason</p>
          <p className="line-clamp-2 text-muted-foreground">
            {request.rejectionReason}
          </p>
        </div>
      )}
    </GridCard>
  );
}
