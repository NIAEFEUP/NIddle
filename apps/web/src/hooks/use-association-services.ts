import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import type { RequestItem } from "@/components/admin/requests/request-types";
import { toast } from "@/components/ui/toast";
import {
  apiClient,
  fetchAllPages,
  getErrorMessage,
  runBulkOperation,
  unwrapData,
} from "@/lib/api-client";

export const DAYS_OF_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

export interface ScheduleSlot {
  id?: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  endTime: string;
}

export interface ServiceFaculty {
  id: string;
  name: string;
  acronym?: string;
}

export interface ServiceCourse {
  id: string;
  name: string;
  acronym?: string;
}

export interface Service {
  id: string;
  name: string;
  email?: string | null;
  location?: string | null;
  phoneNumber?: string | null;
  schedule?: ScheduleSlot[];
  faculty: ServiceFaculty | null;
  course: ServiceCourse | null;
  createdBy?: {
    id: string;
    name: string;
    acronym?: string;
  };
}

export type ServiceStatus =
  | "Active"
  | "Pending Creation"
  | "Pending Update"
  | "Pending Deletion";

export interface ServiceTableRow extends Service {
  status: ServiceStatus;
  pendingRequest?: RequestItem;
  isPendingCreate?: boolean;
}

export interface ServiceFormData {
  name: string;
  location: string;
  email?: string;
  phoneNumber?: string;
  facultyId?: string;
  courseId?: string;
  schedule: ScheduleSlot[];
}

function normalizeTime(time?: string): string {
  if (!time) return "09:00";
  return time.slice(0, 5);
}

export function normalizeSchedule(schedule?: ScheduleSlot[]): ScheduleSlot[] {
  if (!Array.isArray(schedule)) return [];
  return schedule.map((slot) => ({
    dayOfWeek: slot.dayOfWeek,
    startTime: normalizeTime(slot.startTime),
    endTime: normalizeTime(slot.endTime),
  }));
}

export function useAssociationServices(associationId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["association-services-list", associationId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["association-services-requests", associationId],
      }),
      queryClient.invalidateQueries({ queryKey: ["admin-requests-list"] }),
    ]);
  };

  const servicesQuery = useQuery<Service[], Error>({
    queryKey: ["association-services-list", associationId],
    queryFn: () =>
      fetchAllPages<Service>(`/api/services?createdById=${associationId}`),
    enabled: Boolean(associationId),
  });

  const requestsQuery = useQuery<RequestItem[], Error>({
    queryKey: ["association-services-requests", associationId],
    queryFn: () =>
      fetchAllPages<RequestItem>("/api/requests?type=Service&status=Pending", {
        headers: associationId
          ? { "x-active-association": associationId }
          : undefined,
      }),
    enabled: Boolean(associationId),
  });

  const facultiesQuery = useQuery<ServiceFaculty[], Error>({
    queryKey: ["admin-faculties-all"],
    queryFn: () => fetchAllPages<ServiceFaculty>("/api/faculties"),
  });

  const coursesQuery = useQuery<ServiceCourse[], Error>({
    queryKey: ["admin-courses-all"],
    queryFn: () => fetchAllPages<ServiceCourse>("/api/courses"),
  });

  const faculties = unwrapData(facultiesQuery.data);
  const courses = unwrapData(coursesQuery.data);
  const services = unwrapData(servicesQuery.data);
  const pendingRequests = unwrapData(requestsQuery.data);

  const serviceRows: ServiceTableRow[] = React.useMemo(() => {
    const facultyMap = new Map(faculties.map((f) => [f.id, f]));
    const courseMap = new Map(courses.map((c) => [c.id, c]));

    const pendingByTargetId = new Map<string, RequestItem>();
    const pendingCreateRows: ServiceTableRow[] = [];

    for (const req of pendingRequests) {
      if (req.status !== "Pending" || req.type !== "Service") continue;

      if (req.action === "Create") {
        const payload = req.payload ?? {};
        const facultyId =
          typeof payload.facultyId === "string" ? payload.facultyId : undefined;
        const courseId =
          typeof payload.courseId === "string" ? payload.courseId : undefined;

        pendingCreateRows.push({
          id: `pending-${req.id}`,
          name:
            typeof payload.name === "string" && payload.name.trim()
              ? payload.name
              : "Untitled Service",
          location:
            typeof payload.location === "string" ? payload.location : null,
          email: typeof payload.email === "string" ? payload.email : null,
          phoneNumber:
            typeof payload.phoneNumber === "string"
              ? payload.phoneNumber
              : null,
          schedule: Array.isArray(payload.schedule)
            ? normalizeSchedule(payload.schedule as ScheduleSlot[])
            : [],
          faculty: facultyId ? (facultyMap.get(facultyId) ?? null) : null,
          course: courseId ? (courseMap.get(courseId) ?? null) : null,
          status: "Pending Creation",
          pendingRequest: req,
          isPendingCreate: true,
        });
      } else if (req.targetService?.id) {
        const existing = pendingByTargetId.get(req.targetService.id);
        if (
          !existing ||
          new Date(req.createdAt).getTime() >
            new Date(existing.createdAt).getTime()
        ) {
          pendingByTargetId.set(req.targetService.id, req);
        }
      }
    }

    const existingRows: ServiceTableRow[] = services.map((service) => {
      const pendingRequest = pendingByTargetId.get(service.id);
      let status: ServiceStatus = "Active";
      if (pendingRequest?.action === "Delete Existing") {
        status = "Pending Deletion";
      } else if (pendingRequest?.action === "Update Existing") {
        status = "Pending Update";
      }

      return {
        ...service,
        status,
        pendingRequest,
        isPendingCreate: false,
      };
    });

    return [...pendingCreateRows, ...existingRows];
  }, [services, pendingRequests, faculties, courses]);

  const createServiceRequestMutation = useMutation({
    mutationFn: (payload: ServiceFormData) => {
      if (!associationId) {
        throw new Error("No active association selected.");
      }
      return apiClient<RequestItem>("/api/requests", {
        method: "POST",
        headers: {
          "x-active-association": associationId,
        },
        body: JSON.stringify({
          type: "Service",
          action: "Create",
          payload,
        }),
      });
    },
    onSuccess: async () => {
      toast.add({
        type: "success",
        title: "Creation request submitted",
        description:
          "A request to create this service has been sent to an admin for approval. You can track it in the requests page or in the status column.",
      });
      await invalidateCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const updateServiceRequestMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ServiceFormData }) => {
      if (!associationId) {
        throw new Error("No active association selected.");
      }
      return apiClient<RequestItem>("/api/requests", {
        method: "POST",
        headers: {
          "x-active-association": associationId,
        },
        body: JSON.stringify({
          type: "Service",
          action: "Update Existing",
          targetId: id,
          payload,
        }),
      });
    },
    onSuccess: async () => {
      toast.add({
        type: "success",
        title: "Update request submitted",
        description:
          "A request to update this service has been sent to an admin for approval. You can track it in the requests page or in the status column.",
      });
      await invalidateCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const deleteServiceRequestMutation = useMutation({
    mutationFn: (id: string) => {
      if (!associationId) {
        throw new Error("No active association selected.");
      }
      return apiClient<RequestItem>("/api/requests", {
        method: "POST",
        headers: {
          "x-active-association": associationId,
        },
        body: JSON.stringify({
          type: "Service",
          action: "Delete Existing",
          targetId: id,
        }),
      });
    },
    onSuccess: async () => {
      toast.add({
        type: "success",
        title: "Deletion request submitted",
        description:
          "A request to delete this service has been sent to an admin for approval. You can track it in the requests page or in the status column.",
      });
      await invalidateCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteServiceRequestsMutation = useMutation({
    mutationFn: (ids: string[]) => {
      if (!associationId) {
        throw new Error("No active association selected.");
      }
      return runBulkOperation(
        ids,
        (id) => id,
        (id) =>
          apiClient<RequestItem>("/api/requests", {
            method: "POST",
            headers: {
              "x-active-association": associationId,
            },
            body: JSON.stringify({
              type: "Service",
              action: "Delete Existing",
              targetId: id,
            }),
          }),
        (failed, total) =>
          `Failed to submit deletion requests for ${failed} of ${total} services.`,
      );
    },
    onSettled: async () => {
      await invalidateCaches();
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Deletion requests submitted",
        description: `Submitted ${ids.length} deletion ${ids.length === 1 ? "request" : "requests"} for admin approval.`,
      });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Bulk request failed",
        description: getErrorMessage(err),
      });
    },
  });

  return {
    serviceRows,
    faculties,
    courses,
    isLoading: servicesQuery.isLoading || requestsQuery.isLoading,
    isError: servicesQuery.isError || requestsQuery.isError,
    error: servicesQuery.error || requestsQuery.error,
    createServiceRequestMutation,
    updateServiceRequestMutation,
    deleteServiceRequestMutation,
    bulkDeleteServiceRequestsMutation,
  };
}
