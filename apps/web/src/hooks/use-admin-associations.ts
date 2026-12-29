import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import type { Association } from "@/hooks/use-auth";
import {
  apiClient,
  fetchAllPages,
  getErrorMessage,
  runBulkOperation,
  unwrapData,
} from "@/lib/api-client";
import type { components } from "@/lib/api-types";

export type AssociationFormData = components["schemas"]["CreateAssociationDto"];

export function useAdminAssociations() {
  const queryClient = useQueryClient();

  const invalidateAssociationCaches = (includeDependents = true) => {
    queryClient.invalidateQueries({ queryKey: ["admin-associations-list"] });
    queryClient.invalidateQueries({ queryKey: ["admin-associations-all"] });
    queryClient.invalidateQueries({ queryKey: ["auth-user"] });
    if (includeDependents) {
      queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-requests-list"] });
    }
  };

  const associationsQuery = useQuery<Association[], Error>({
    queryKey: ["admin-associations-list"],
    queryFn: () => fetchAllPages<Association>("/api/associations"),
  });

  const createAssociationMutation = useMutation({
    mutationFn: (payload: AssociationFormData) =>
      apiClient<Association>("/api/associations", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Association created",
        description: "New association successfully registered.",
      });
      invalidateAssociationCaches(false);
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Creation failed",
        description: getErrorMessage(err),
      });
    },
  });

  const updateAssociationMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<AssociationFormData>;
    }) =>
      apiClient<Association>(`/api/associations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Association updated",
        description: "Association details updated successfully.",
      });
      invalidateAssociationCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Update failed",
        description: getErrorMessage(err),
      });
    },
  });

  const deleteAssociationMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient<void>(`/api/associations/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Association deleted",
        description: "Association deleted successfully.",
      });
      invalidateAssociationCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteAssociationsMutation = useMutation({
    mutationFn: (ids: string[]) =>
      runBulkOperation(
        ids,
        (id) => id,
        (id) =>
          apiClient<void>(`/api/associations/${id}`, {
            method: "DELETE",
          }),
        (failed, total) =>
          `Failed to delete ${failed} of ${total} associations.`,
      ),
    onSettled: () => {
      invalidateAssociationCaches();
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Associations deleted",
        description: `Successfully deleted ${ids.length} ${ids.length === 1 ? "association" : "associations"}.`,
      });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  return {
    associations: unwrapData(associationsQuery.data),
    isLoading: associationsQuery.isLoading,
    isError: associationsQuery.isError,
    error: associationsQuery.error,
    createAssociationMutation,
    updateAssociationMutation,
    deleteAssociationMutation,
    bulkDeleteAssociationsMutation,
  };
}
