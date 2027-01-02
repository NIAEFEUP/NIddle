import type { Association, User } from "@/hooks/use-auth";
import { downloadCsv } from "@/lib/csv-export";

export type RequestStatus = "Pending" | "Approved" | "Rejected";
export type RequestType = "Service" | "Event" | "Product";
export type RequestAction = "Create" | "Update Existing" | "Delete Existing";

export interface ScheduleItem {
  dayOfWeek: number | string;
  startTime?: string;
  endTime?: string;
  openingTime?: string;
  closingTime?: string;
  start?: string;
  end?: string;
  open?: string;
  close?: string;
}

export interface RequestItem {
  id: string;
  action: RequestAction;
  type: RequestType;
  status: RequestStatus;
  requestedBy: User | null;
  targetAssociation: Association | null;
  createdAt: string;
  updatedAt: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  payload: Record<string, any> | null;
  targetEvent: Record<string, any> | null;
  targetService: Record<string, any> | null;
  targetProduct: Record<string, any> | null;
}

export function getRequestTarget(
  request: RequestItem,
): Record<string, any> | null {
  return (
    request.targetEvent ||
    request.targetService ||
    request.targetProduct ||
    null
  );
}

/**
 * Extracts the best display title for the request item
 */
export function getRequestTitle(request: RequestItem): string {
  const payloadName = request.payload?.name ?? request.payload?.title;
  if (payloadName && typeof payloadName === "string" && payloadName.trim()) {
    return payloadName;
  }

  if (request.targetEvent?.name) {
    return request.targetEvent.name;
  }

  if (request.targetService?.name) {
    return request.targetService.name;
  }

  if (request.targetProduct?.title) {
    return request.targetProduct.title;
  }

  return "Untitled Request";
}

/**
 * Extracts a concise summary subtitle for the request (e.g. Event or Service)
 */
export function getRequestSubtitle(request: RequestItem): string {
  return request.type;
}

/**
 * Downloads the requests as CSV. The admin scope adds the target association and requester email.
 */
export function exportRequestsToCsv(
  requests: RequestItem[],
  scope: "admin" | "association" = "admin",
): void {
  const isAdmin = scope === "admin";
  const filename = `requests-${new Date().toISOString().slice(0, 10)}.csv`;
  const headers = [
    "ID",
    "Resource Title",
    "Type",
    "Action",
    ...(isAdmin ? ["Target Association"] : []),
    "Requester Name",
    ...(isAdmin ? ["Requester Email"] : []),
    "Status",
    "Rejection Reason",
    "Created At",
    "Reviewed At",
  ];
  const rows = requests.map((r) => [
    r.id,
    getRequestTitle(r),
    r.type,
    r.action,
    ...(isAdmin
      ? [r.targetAssociation?.acronym || r.targetAssociation?.name || ""]
      : []),
    r.requestedBy?.name || "",
    ...(isAdmin ? [r.requestedBy?.email || ""] : []),
    r.status,
    r.rejectionReason || "",
    r.createdAt,
    r.reviewedAt || "",
  ]);
  downloadCsv(filename, headers, rows);
}
