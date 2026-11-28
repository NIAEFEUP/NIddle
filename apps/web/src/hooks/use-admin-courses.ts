import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import {
  apiClient,
  fetchAllPages,
  getErrorMessage,
  runBulkOperation,
  unwrapData,
} from "@/lib/api-client";

export interface Faculty {
  id: string;
  name: string;
  acronym: string;
}

export interface Course {
  id: string;
  name: string;
  acronym: string;
  faculties?: Faculty[];
}

export interface CourseFormData {
  name: string;
  acronym: string;
  facultyIds?: string[];
}

export function useAdminCourses() {
  const queryClient = useQueryClient();

  const coursesQuery = useQuery<Course[], Error>({
    queryKey: ["admin-courses-list"],
    queryFn: () => fetchAllPages<Course>("/api/courses"),
  });

  const facultiesQuery = useQuery<Faculty[], Error>({
    queryKey: ["admin-faculties-all"],
    queryFn: () => fetchAllPages<Faculty>("/api/faculties"),
  });

  const createCourseMutation = useMutation({
    mutationFn: (payload: CourseFormData) =>
      apiClient<Course>("/api/courses", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Course created",
        description: "New course successfully registered.",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-courses-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-courses-all"] });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Creation failed",
        description: getErrorMessage(err),
      });
    },
  });

  const updateCourseMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<CourseFormData>;
    }) =>
      apiClient<Course>(`/api/courses/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Course updated",
        description: "Course details updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-courses-list"] });
      queryClient.invalidateQueries({ queryKey: ["admin-courses-all"] });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Update failed",
        description: getErrorMessage(err),
      });
    },
  });

  const deleteCourseMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient<void>(`/api/courses/${id}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      toast.add({
        type: "success",
        title: "Course deleted",
        description: "Course deleted successfully.",
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-courses-list"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-courses-all"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-faculties-all"] }),
      ]);
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Delete failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteCoursesMutation = useMutation({
    mutationFn: (ids: string[]) =>
      runBulkOperation(
        ids,
        (id) => id,
        (id) =>
          apiClient<void>(`/api/courses/${id}`, {
            method: "DELETE",
          }),
        (failed, total) => `Failed to delete ${failed} of ${total} courses.`,
      ),
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-courses-list"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-courses-all"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-faculties-all"] }),
      ]);
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Courses deleted",
        description: `Successfully deleted ${ids.length} ${ids.length === 1 ? "course" : "courses"}.`,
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
    courses: unwrapData(coursesQuery.data),
    faculties: unwrapData(facultiesQuery.data),
    isLoading: coursesQuery.isLoading,
    isError: coursesQuery.isError,
    error: coursesQuery.error,
    createCourseMutation,
    updateCourseMutation,
    deleteCourseMutation,
    bulkDeleteCoursesMutation,
  };
}
