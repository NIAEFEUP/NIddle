import type { ColumnDef } from "@tanstack/react-table";
import { ExternalLink } from "lucide-react";
import {
  DataTableEntityCell,
  DataTableSortableHeader,
  getActionsColumn,
  getSelectColumn,
} from "@/components/data-table/data-table-column-helpers";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/hooks/use-association-products";
import { getInitials } from "@/lib/utils";

export const productColumnLabels: Record<string, string> = {
  title: "Title",
  slug: "Slug",
  targetAudience: "Target Audience",
  links: "Links",
  isArchived: "Status",
};

export interface GetProductColumnsProps {
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function getProductColumns({
  onEdit,
  onDelete,
}: GetProductColumnsProps): ColumnDef<Product>[] {
  return [
    getSelectColumn<Product>(),
    {
      accessorKey: "title",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Title" />
      ),
      cell: ({ row }) => {
        const { title, slogan } = row.original;
        const initials = getInitials(title, "P");
        return (
          <DataTableEntityCell
            name={title}
            initials={initials}
            subtitle={slogan || undefined}
          />
        );
      },
    },
    {
      accessorKey: "slug",
      header: "Slug",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.slug}
        </span>
      ),
    },
    {
      accessorKey: "targetAudience",
      header: "Target Audience",
      cell: ({ row }) => {
        const audience = row.original.targetAudience;
        if (!audience) {
          return (
            <span className="text-xs font-medium text-muted-foreground">—</span>
          );
        }
        return (
          <span className="text-xs font-medium text-foreground line-clamp-1 max-w-xs">
            {audience}
          </span>
        );
      },
    },
    {
      accessorKey: "links",
      header: "Links",
      enableSorting: false,
      cell: ({ row }) => {
        const links = row.original.links ?? [];
        if (links.length === 0) {
          return (
            <span className="text-xs font-medium text-muted-foreground">
              None
            </span>
          );
        }
        return (
          <div className="flex flex-wrap gap-1 max-w-xs">
            {links.map((link) => (
              <a
                key={`${link.tag}-${link.label}-${link.url}`}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center"
              >
                <Badge
                  variant={link.tag === "Technology" ? "secondary" : "outline"}
                  className="text-[11px] hover:bg-accent"
                >
                  {link.label}
                  <ExternalLink className="size-2.5" />
                </Badge>
              </a>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: "isArchived",
      header: "Status",
      cell: ({ row }) => {
        const isArchived = row.original.isArchived;
        return (
          <Badge variant={isArchived ? "secondary" : "default"}>
            {isArchived ? "Archived" : "Active"}
          </Badge>
        );
      },
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        const statusValue = row.original.isArchived ? "archived" : "active";
        if (Array.isArray(filterValue)) {
          if (filterValue.length === 0 || filterValue.includes("all")) {
            return true;
          }
          return filterValue.includes(statusValue);
        }
        return statusValue === String(filterValue);
      },
    },
    getActionsColumn<Product>({ onEdit, onDelete }),
  ];
}
