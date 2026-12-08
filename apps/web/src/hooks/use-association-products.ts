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
