import { useQuery } from "@tanstack/react-query";
import { AlertCircle, Code2, FileText } from "lucide-react";
import {
  RequestActionBadge,
  RequestStatusBadge,
  RequestTypeBadge,
} from "@/components/admin/requests/request-badges";
import { RequestDiffViewer } from "@/components/admin/requests/request-diff-viewer";
import {
  getRequestTitle,
  type RequestItem,
} from "@/components/admin/requests/request-types";
import { InitialsAvatar } from "@/components/common/initials-avatar";
import { Button } from "@/components/ui/button";
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiClient, fetchAllPages } from "@/lib/api-client";
import { getInitials } from "@/lib/utils";

interface NamedEntity {
  id: string;
  name: string;
  acronym?: string;
}

export interface RequestDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: RequestItem | null;
  /** Sent as x-active-association; required when the viewer is not an admin. */
  associationId?: string;
  onApprove?: (request: RequestItem) => void;
  onReject?: (request: RequestItem) => void;
}

export function RequestDetailDialog({
  open,
  onOpenChange,
  request,
  associationId,
  onApprove,
  onReject,
}: RequestDetailDialogProps) {
  const {
    data: fullRequest,
    isLoading: isDetailLoading,
    isError: isDetailError,
    isFetching: isDetailFetching,
    refetch: refetchDetail,
  } = useQuery({
    queryKey: ["request-detail", request?.id],
    queryFn: () =>
      apiClient<RequestItem>(`/api/requests/${request?.id}`, {
        headers: associationId
          ? { "x-active-association": associationId }
          : undefined,
      }),
    enabled: Boolean(open && request?.id),
  });

  const { data: faculties = [] } = useQuery<NamedEntity[]>({
    queryKey: ["admin-faculties-all"],
    queryFn: () => fetchAllPages<NamedEntity>("/api/faculties"),
    enabled: open,
  });

  const { data: courses = [] } = useQuery<NamedEntity[]>({
    queryKey: ["admin-courses-all"],
    queryFn: () => fetchAllPages<NamedEntity>("/api/courses"),
    enabled: open,
  });

  const activeRequest = fullRequest ?? request;
  // Creates and reviewed updates are summarized from the payload alone, which the list row has.
  const needsTarget =
    activeRequest?.action === "Delete Existing" ||
    (activeRequest?.action === "Update Existing" &&
      activeRequest.status === "Pending");
  const isTargetLoading = needsTarget && isDetailLoading && !fullRequest;
  // The list row lacks relations (e.g. schedule), so diffing against it shows false changes.
  const isTargetUnavailable = needsTarget && isDetailError && !fullRequest;

  if (!activeRequest) return null;

  const title = getRequestTitle(activeRequest);
  const assocName =
    activeRequest.targetAssociation?.name ||
    activeRequest.targetAssociation?.acronym ||
    "Unknown Association";
  const assocAcronym = activeRequest.targetAssociation?.acronym;
  const assocInitials = getInitials(assocAcronym || assocName, "A");

  const requesterName = activeRequest.requestedBy?.name || "System";
  const requesterEmail = activeRequest.requestedBy?.email;
  const requesterInitials = getInitials(requesterName, "U");

  const createdDate = new Date(activeRequest.createdAt).toLocaleString(
    undefined,
    {
      dateStyle: "medium",
      timeStyle: "short",
    },
  );

  const reviewedDate = activeRequest.reviewedAt
    ? new Date(activeRequest.reviewedAt).toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  const hasActions =
    activeRequest.status === "Pending" &&
    (Boolean(onApprove) || Boolean(onReject));

  const jsonData =
    activeRequest.action === "Create"
      ? { payload: activeRequest.payload }
      : activeRequest.action === "Update Existing"
        ? {
            proposedPayload: activeRequest.payload,
            currentResource:
              activeRequest.targetEvent || activeRequest.targetService || null,
          }
        : {
            target:
              activeRequest.targetEvent || activeRequest.targetService || null,
            requestInfo: {
              id: activeRequest.id,
              type: activeRequest.type,
              action: activeRequest.action,
            },
          };

  const jsonString = JSON.stringify(jsonData, null, 2);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl lg:max-w-4xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="px-5 py-4 border-b space-y-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <RequestTypeBadge
              type={activeRequest.type}
              className="text-[11px]"
            />
            <RequestActionBadge
              action={activeRequest.action}
              className="text-[11px]"
            />
          </div>
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {title}
          </DialogTitle>
        </DialogHeader>

        {/* 2-Column Layout */}
        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Column (Left, 2 cols): Switchable GUI Summary vs JSON Payload */}
          <div className="md:col-span-2">
            <Tabs defaultValue="summary" className="w-full space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    {activeRequest.action === "Create"
                      ? "Resource Details"
                      : activeRequest.action === "Update Existing"
                        ? activeRequest.status === "Pending"
                          ? "Proposed Changes"
                          : "Submitted Update Payload"
                        : "Resource to Delete"}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {activeRequest.action === "Create"
                      ? `Review details for the new ${activeRequest.type.toLowerCase()} submission.`
                      : activeRequest.action === "Update Existing"
                        ? activeRequest.status === "Approved"
                          ? `This ${activeRequest.type.toLowerCase()} update was approved and applied.`
                          : activeRequest.status === "Rejected"
                            ? `This ${activeRequest.type.toLowerCase()} update request was rejected.`
                            : "Review differences between current resource and proposed changes."
                        : activeRequest.status === "Approved"
                          ? `This ${activeRequest.type.toLowerCase()} was removed upon approval.`
                          : activeRequest.status === "Rejected"
                            ? `This request to remove the ${activeRequest.type.toLowerCase()} was rejected.`
                            : `This live ${activeRequest.type.toLowerCase()} has been requested for removal.`}
                  </p>
                </div>

                <TabsList className="shrink-0 h-7 p-0.5">
                  <TabsTrigger
                    value="summary"
                    className="text-xs gap-1 px-2.5 py-0.5"
                  >
                    <FileText className="size-3" />
                    Summary
                  </TabsTrigger>
                  <TabsTrigger
                    value="json"
                    className="text-xs gap-1 px-2.5 py-0.5"
                  >
                    <Code2 className="size-3" />
                    JSON
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* GUI Summary View */}
              <TabsContent value="summary" className="mt-0">
                {isTargetUnavailable ? (
                  <div className="flex flex-col items-center gap-2 rounded-lg border bg-card p-4 text-center text-xs text-muted-foreground">
                    <p>Couldn't load the current resource to compare.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isDetailFetching}
                      onClick={() => refetchDetail()}
                    >
                      Try again
                    </Button>
                  </div>
                ) : (
                  <RequestDiffViewer
                    request={activeRequest}
                    faculties={faculties}
                    courses={courses}
                    isLoading={isTargetLoading}
                  />
                )}
              </TabsContent>

              {/* JSON Payload View */}
              <TabsContent value="json" className="mt-0">
                <CodeBlock size="sm">
                  <CodeBlockHeader className="px-3 pt-2">
                    <CodeBlockTitle>payload.json</CodeBlockTitle>
                    <CodeBlockActions>
                      <CodeBlockCopyButton value={jsonString} />
                    </CodeBlockActions>
                  </CodeBlockHeader>
                  <CodeBlockContent className="max-h-[48vh] text-xs px-3 py-2">
                    {jsonString}
                  </CodeBlockContent>
                </CodeBlock>
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar Column (Right, 1 col): Metadata & Context */}
          <div className="md:col-span-1 space-y-4 md:border-l md:pl-5">
            {/* Status Section */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block">
                Status
              </span>
              <div>
                <RequestStatusBadge status={activeRequest.status} />
              </div>

              {activeRequest.status === "Rejected" &&
                activeRequest.rejectionReason && (
                  <div className="rounded-md border border-destructive/20 bg-destructive/10 p-2.5 mt-2 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                      <AlertCircle className="size-3.5" />
                      Rejection Reason
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">
                      {activeRequest.rejectionReason}
                    </p>
                  </div>
                )}
            </div>

            <Separator />

            {/* Target Association */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block">
                Association
              </span>
              <div className="flex items-center gap-2.5">
                <InitialsAvatar initials={assocInitials} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate leading-tight">
                    {assocName}
                  </p>
                  {assocAcronym && assocAcronym !== assocName && (
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {assocAcronym}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Requested By */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block">
                Requested by
              </span>
              <div className="flex items-center gap-2.5">
                <InitialsAvatar initials={requesterInitials} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground truncate leading-tight">
                    {requesterName}
                  </p>
                  {requesterEmail && (
                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                      {requesterEmail}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <Separator />

            {/* Timestamps */}
            <div className="space-y-3 text-xs">
              <div className="space-y-0.5">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block">
                  Submitted
                </span>
                <p className="text-foreground">{createdDate}</p>
              </div>
              {reviewedDate && (
                <div className="space-y-0.5">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground block">
                    Reviewed
                  </span>
                  <p className="text-foreground">{reviewedDate}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        {hasActions && (
          <DialogFooter className="m-0 px-5 py-3 border-t bg-muted/20 flex flex-row items-center justify-end gap-2.5 sm:justify-end shrink-0">
            {onReject && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onReject(activeRequest);
                }}
              >
                Reject
              </Button>
            )}
            {onApprove && (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onApprove(activeRequest);
                }}
              >
                Approve Request
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
