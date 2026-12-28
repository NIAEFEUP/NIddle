import type { components } from "@/lib/api-types";

export type ScheduleItem = components["schemas"]["Schedule"];
export type RequestItem = components["schemas"]["Request"];

export type RequestStatus = RequestItem["status"];
export type RequestType = RequestItem["type"];
export type RequestAction = RequestItem["action"];

/**
 * Extracts the best display title for the request item
 */
export function getRequestTitle(request: RequestItem): string {
  const payloadName = request.payload?.name;
  if (payloadName && typeof payloadName === "string" && payloadName.trim()) {
    return payloadName;
  }

  if (request.targetEvent?.name) {
    return request.targetEvent.name;
  }

  if (request.targetService?.name) {
    return request.targetService.name;
  }

  return "Untitled Request";
}

/**
 * Extracts a concise summary subtitle for the request (e.g. Event or Service)
 */
export function getRequestSubtitle(request: RequestItem): string {
  return request.type;
}
