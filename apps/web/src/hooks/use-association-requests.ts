import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RequestItem } from "@/components/admin/requests/request-types";
import { toast } from "@/components/ui/toast";
import {
  apiClient,
  BulkOperationError,
  fetchAllPages,
  getErrorMessage,
  runBulkOperation,
} from "@/lib/api-client";

export function useAssociationRequests(associationId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ["association-requests", associationId];
  const headers = associationId
    ? { "x-active-association": associationId }
    : undefined;

  const requestsQuery = useQuery<RequestItem[], Error>({
    queryKey,
    queryFn: () => fetchAllPages<RequestItem>("/api/requests", { headers }),
    enabled: Boolean(associationId),
  });

  const deleteRequest = (id: string) =>
    apiClient<void>(`/api/requests/${id}`, { method: "DELETE", headers });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ["request-detail"] });
  };

  const removeFromCache = (ids: string[]) =>
    queryClient.setQueryData<RequestItem[]>(queryKey, (old) =>
      old?.filter((r) => !ids.includes(r.id)),
    );

  const deleteRequestMutation = useMutation({
    mutationFn: deleteRequest,
    onSuccess: (_, id) => {
      removeFromCache([id]);
      toast.add({
        type: "success",
        title: "Request deleted",
        description: "The request was removed.",
      });
      invalidate();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteRequestsMutation = useMutation({
    mutationFn: (ids: string[]) =>
      runBulkOperation(
        ids,
        (id) => id,
        deleteRequest,
        (failed, total) => `Failed to delete ${failed} of ${total} requests.`,
      ),
    onSettled: (_, err, ids) => {
      // On partial failure, drop the deleted rows now and keep the failed ones for retry.
      if (!err) {
        removeFromCache(ids);
      } else if (err instanceof BulkOperationError) {
        removeFromCache(ids.filter((id) => !err.failedIds.includes(id)));
      }
      invalidate();
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Requests deleted",
        description: `Deleted ${ids.length} ${ids.length === 1 ? "request" : "requests"}.`,
      });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Bulk delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  return {
    requests: requestsQuery.data ?? [],
    isLoading: requestsQuery.isLoading,
    isError: requestsQuery.isError,
    error: requestsQuery.error,
    deleteRequestMutation,
    bulkDeleteRequestsMutation,
  };
}
