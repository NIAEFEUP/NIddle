import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import type { Association, User } from "@/hooks/use-auth";
import {
  apiClient,
  fetchAllPages,
  getErrorMessage,
  runBulkOperation,
  unwrapData,
} from "@/lib/api-client";
import type { components } from "@/lib/api-types";

export type UserFormData = Omit<
  components["schemas"]["CreateUserDto"],
  "password"
> & {
  password?: string;
  isAdmin: boolean;
  associationIds: string[];
};

export function useAdminUsers() {
  const queryClient = useQueryClient();

  const invalidateUserCaches = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users-list"] });
    queryClient.invalidateQueries({ queryKey: ["auth-user"] });
    queryClient.invalidateQueries({ queryKey: ["admin-associations-list"] });
    queryClient.invalidateQueries({ queryKey: ["admin-associations-all"] });
  };

  const usersQuery = useQuery<User[], Error>({
    queryKey: ["admin-users-list"],
    queryFn: () => fetchAllPages<User>("/api/users"),
  });

  const associationsQuery = useQuery<Association[], Error>({
    queryKey: ["admin-associations-all"],
    queryFn: () => fetchAllPages<Association>("/api/associations"),
  });

  const createUserMutation = useMutation({
    mutationFn: (payload: UserFormData) =>
      apiClient<User>("/api/users", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "User created",
        description: "New user successfully registered.",
      });
      invalidateUserCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Registration failed",
        description: getErrorMessage(err),
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UserFormData>;
    }) =>
      apiClient<User>(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "User updated",
        description: "User details updated successfully.",
      });
      invalidateUserCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Update failed",
        description: getErrorMessage(err),
      });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient<void>(`/api/users/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "User deleted",
        description: "User deleted successfully.",
      });
      invalidateUserCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteUsersMutation = useMutation({
    mutationFn: (ids: string[]) =>
      runBulkOperation(
        ids,
        (id) => id,
        (id) =>
          apiClient<void>(`/api/users/${id}`, {
            method: "DELETE",
          }),
        (failed, total) => `Failed to delete ${failed} of ${total} users.`,
      ),
    onSettled: () => {
      invalidateUserCaches();
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Users deleted",
        description: `Successfully deleted ${ids.length} ${ids.length === 1 ? "user" : "users"}.`,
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
    users: unwrapData(usersQuery.data),
    associations: unwrapData(associationsQuery.data),
    isLoading: usersQuery.isLoading,
    isError: usersQuery.isError,
    error: usersQuery.error,
    createUserMutation,
    updateUserMutation,
    deleteUserMutation,
    bulkDeleteUsersMutation,
  };
}
