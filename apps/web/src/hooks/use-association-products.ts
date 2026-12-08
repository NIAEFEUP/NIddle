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
  description: string;
  slogan?: string | null;
  targetAudience?: string | null;
  links?: ProductLink[] | null;
  isArchived: boolean;
  createdBy: Association;
}

export interface ProductFormData {
  title: string;
  description: string;
  slogan?: string;
  targetAudience?: string;
  links?: ProductLink[];
  isArchived?: boolean;
}

export function useAssociationProducts(associationId?: string) {
  const queryClient = useQueryClient();

  const invalidateProductCaches = () => {
    queryClient.invalidateQueries({
      queryKey: ["association-products", associationId],
    });
  };

  const productsQuery = useQuery<Product[], Error>({
    queryKey: ["association-product", associationId],
    queryFn: () =>
      fetchAllPages<Product>(`/api/products?createdById=${associationId}`),
    enabled: Boolean(associationId),
  });

  const createProductMutation = useMutation({
    mutationFn: (payload: ProductFormData) => {
      if (!associationId) {
        throw new Error("No active association selected.");
      }
      return apiClient<Product>("/api/products", {
        method: "POST",
        headers: { "x-active-association": associationId },
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      toast.add({
        type: "success",
        title: "Product created",
        description: "New product successfully registered.",
      });
      invalidateProductCaches();
    },
    onError: (err) => {
      toast.add({
        type: "error",
        title: "Creation failed",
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
  };
}
