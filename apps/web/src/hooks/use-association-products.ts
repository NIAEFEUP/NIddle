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

export type ProductLinkTag = "Social" | "Technology";

export interface ProductLink {
  label: string;
  url: string;
  tag: ProductLinkTag;
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  slogan?: string | null;
  targetAudience?: string | null;
  links?: ProductLink[] | null;
  isArchived: boolean;
  createdBy: Association;
}

export interface ProductFormData {
  title: string;
  slug: string;
  description: string;
  slogan?: string | null;
  targetAudience?: string | null;
  links?: ProductLink[] | null;
  isArchived?: boolean;
}

export function useAssociationProducts(associationId?: string) {
  const queryClient = useQueryClient();

  const invalidateProductCaches = () => {
    queryClient.invalidateQueries({
      queryKey: ["association-products", associationId],
    });
    queryClient.invalidateQueries({
      queryKey: ["admin-requests-list"],
    });
  };

  const requireAssociationId = (): string => {
    if (!associationId) {
      throw new Error("No active association selected.");
    }
    return associationId;
  };

  const productsQuery = useQuery<Product[], Error>({
    queryKey: ["association-products", associationId],
    queryFn: () =>
      fetchAllPages<Product>(`/api/products?createdById=${associationId}`),
    enabled: Boolean(associationId),
  });

  const createProductMutation = useMutation({
    mutationFn: (payload: ProductFormData) => {
      const activeAssociationId = requireAssociationId();
      return apiClient("/api/requests", {
        method: "POST",
        headers: { "x-active-association": activeAssociationId },
        body: JSON.stringify({
          type: "Product",
          action: "Create",
          payload,
        }),
      });
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Creation request submitted",
        description: "Your new product request is pending admin approval.",
      });
      invalidateProductCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<ProductFormData>;
    }) => {
      const activeAssociationId = requireAssociationId();
      return apiClient("/api/requests", {
        method: "POST",
        headers: { "x-active-association": activeAssociationId },
        body: JSON.stringify({
          type: "Product",
          action: "Update Existing",
          targetId: id,
          payload,
        }),
      });
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Update request submitted",
        description: "Your product changes are pending admin approval.",
      });
      invalidateProductCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: string) => {
      const activeAssociationId = requireAssociationId();
      return apiClient("/api/requests", {
        method: "POST",
        headers: { "x-active-association": activeAssociationId },
        body: JSON.stringify({
          type: "Product",
          action: "Delete Existing",
          targetId: id,
        }),
      });
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Delete request submitted",
        description: "Your product deletion is pending admin approval.",
      });
      invalidateProductCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  const bulkDeleteProductsMutation = useMutation({
    mutationFn: (ids: string[]) => {
      const activeAssociationId = requireAssociationId();
      return runBulkOperation(
        ids,
        (id) => id,
        (id) =>
          apiClient("/api/requests", {
            method: "POST",
            headers: { "x-active-association": activeAssociationId },
            body: JSON.stringify({
              type: "Product",
              action: "Delete Existing",
              targetId: id,
            }),
          }),
        (failed, total) =>
          `Failed to submit removal requests for ${failed} of ${total} products.`,
      );
    },
    onSettled: () => {
      invalidateProductCaches();
    },
    onSuccess: (_, ids) => {
      toast.add({
        type: "success",
        title: "Removal requests submitted",
        description: `Successfully requested removal for ${ids.length} ${ids.length === 1 ? "product" : "products"}.`,
      });
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Request failed",
        description: getErrorMessage(err),
      });
    },
  });

  return {
    products: unwrapData(productsQuery.data),
    isLoading: productsQuery.isLoading,
    isError: productsQuery.isError,
    error: productsQuery.error,
    createProductMutation,
    updateProductMutation,
    deleteProductMutation,
    bulkDeleteProductsMutation,
  };
}
