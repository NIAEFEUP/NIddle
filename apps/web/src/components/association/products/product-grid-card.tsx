import { Edit2, ExternalLink, Link2, Trash2, Users } from "lucide-react";
import { InitialsAvatar } from "@/components/common/initials-avatar";
import { GridCard } from "@/components/data-table/grid-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Product } from "@/hooks/use-association-products";
import { getInitials } from "@/lib/utils";

export interface ProductGridCardProps {
  product: Product;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export function ProductGridCard({
  product,
  isSelected = false,
  onSelectChange,
  onEdit,
  onDelete,
}: ProductGridCardProps) {
  const initials = getInitials(product.title, "P");
  const links = product.links ?? [];

  return (
    <GridCard
      avatar={<InitialsAvatar initials={initials} size="md" />}
      title={product.title}
      subtitle={product.slogan || undefined}
      badge={
        <Badge
          variant={product.isArchived ? "secondary" : "default"}
          className="text-[10px] h-4 px-1.5"
        >
          {product.isArchived ? "Archived" : "Active"}
        </Badge>
      }
      isSelected={isSelected}
      onSelectChange={onSelectChange}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            onClick={() => onEdit(product)}
          >
            <Edit2 className="size-3 mr-1.5" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50/10"
            onClick={() => onDelete(product)}
          >
            <Trash2 className="size-3 mr-1.5" />
            Request Removal
          </Button>
        </>
      }
    >
      <p className="text-muted-foreground line-clamp-2">
        {product.description}
      </p>

      <div className="flex justify-between items-center gap-2 mt-1">
        <span className="text-muted-foreground shrink-0">Slug:</span>
        <span className="font-mono text-xs font-medium text-foreground truncate">
          {product.slug}
        </span>
      </div>

      {product.targetAudience && (
        <div className="flex justify-between items-center gap-2">
          <span className="text-muted-foreground shrink-0">Audience:</span>
          <div className="flex items-center gap-1 font-medium text-foreground min-w-0">
            <Users className="size-3 text-muted-foreground shrink-0" />
            <span className="truncate">{product.targetAudience}</span>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center gap-2">
        <span className="text-muted-foreground">Links:</span>
        <div className="flex items-center gap-1 font-medium text-foreground">
          <Link2 className="size-3 text-muted-foreground" />
          <span>
            {links.length} {links.length === 1 ? "link" : "links"}
          </span>
        </div>
      </div>

      {links.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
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
                className="text-[10px] hover:bg-accent"
              >
                {link.label}
                <ExternalLink className="size-2.5" />
              </Badge>
            </a>
          ))}
        </div>
      )}
    </GridCard>
  );
}
