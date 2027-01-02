import { Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { FormDialog } from "@/components/common/form-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  Product,
  ProductFormData,
  ProductLink,
  ProductLinkTag,
} from "@/hooks/use-association-products";

export interface ProductFormDialogProps {
  mode: "create" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  isLoading?: boolean;
  onSubmit: (data: ProductFormData) => void;
}

interface EditableProductLink extends ProductLink {
  id: string;
}

interface ProductFormState {
  title: string;
  slug: string;
  description: string;
  slogan: string;
  targetAudience: string;
  links: EditableProductLink[];
  isArchived: boolean;
}

const EMPTY_FORM_STATE: ProductFormState = {
  title: "",
  slug: "",
  description: "",
  slogan: "",
  targetAudience: "",
  links: [],
  isArchived: false,
};

const PRODUCT_LINK_TAGS: ProductLinkTag[] = ["Social", "Technology"];
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function createLinkRowId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      parsed.hostname.includes(".")
    );
  } catch {
    return false;
  }
}

export function ProductFormDialog({
  mode,
  open,
  onOpenChange,
  product,
  isLoading = false,
  onSubmit,
}: ProductFormDialogProps) {
  const isEdit = mode === "edit";

  const [formData, setFormData] =
    React.useState<ProductFormState>(EMPTY_FORM_STATE);
  const [slugTouched, setSlugTouched] = React.useState(false);
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>(
    {},
  );

  React.useEffect(() => {
    if (!open) return;

    if (isEdit && product) {
      setFormData({
        title: product.title,
        slug: product.slug,
        description: product.description,
        slogan: product.slogan ?? "",
        targetAudience: product.targetAudience ?? "",
        links: (product.links ?? []).map((link) => ({
          ...link,
          id: createLinkRowId(),
        })),
        isArchived: product.isArchived,
      });
      setSlugTouched(true);
    } else {
      setFormData({ ...EMPTY_FORM_STATE, links: [] });
      setSlugTouched(false);
    }
    setFormErrors({});
  }, [open, isEdit, product]);

  const clearError = (key: string) => {
    setFormErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleAddLink = () => {
    setFormData((prev) => ({
      ...prev,
      links: [
        ...prev.links,
        { id: createLinkRowId(), label: "", url: "", tag: "Social" },
      ],
    }));
  };

  const handleRemoveLink = (linkId: string) => {
    setFormData((prev) => ({
      ...prev,
      links: prev.links.filter((link) => link.id !== linkId),
    }));
    setFormErrors((prev) => {
      const next = { ...prev };
      delete next[`links.${linkId}.label`];
      delete next[`links.${linkId}.url`];
      return next;
    });
  };

  const handleLinkChange = <K extends keyof ProductLink>(
    linkId: string,
    field: K,
    value: ProductLink[K],
  ) => {
    setFormData((prev) => ({
      ...prev,
      links: prev.links.map((link) =>
        link.id === linkId ? { ...link, [field]: value } : link,
      ),
    }));
    clearError(`links.${linkId}.${field}`);
  };

  const validate = () => {
    const errors: Record<string, string> = {};

    if (!formData.title.trim()) {
      errors.title = "Product title is required.";
    }

    const trimmedSlug = formData.slug.trim();
    if (!trimmedSlug) {
      errors.slug = "Slug is required.";
    } else if (!SLUG_PATTERN.test(trimmedSlug)) {
      errors.slug =
        "Slug must be in lowercase kebab-case (e.g. timetable-selector).";
    }

    if (!formData.description.trim()) {
      errors.description = "Description is required.";
    }

    for (const link of formData.links) {
      if (!link.label.trim()) {
        errors[`links.${link.id}.label`] = "Link label is required.";
      }
      const trimmedUrl = link.url.trim();
      if (!trimmedUrl) {
        errors[`links.${link.id}.url`] = "Link URL is required.";
      } else if (!isValidHttpUrl(trimmedUrl)) {
        errors[`links.${link.id}.url`] =
          "Enter a valid URL starting with http:// or https://.";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const trimmedSlogan = formData.slogan.trim();
    const trimmedAudience = formData.targetAudience.trim();
    const cleanedLinks = formData.links.map((link) => ({
      label: link.label.trim(),
      url: link.url.trim(),
      tag: link.tag,
    }));

    if (isEdit) {
      onSubmit({
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        slogan: trimmedSlogan || null,
        targetAudience: trimmedAudience || null,
        links: cleanedLinks,
        isArchived: formData.isArchived,
      });
    } else {
      onSubmit({
        title: formData.title.trim(),
        slug: formData.slug.trim(),
        description: formData.description.trim(),
        ...(trimmedSlogan ? { slogan: trimmedSlogan } : {}),
        ...(trimmedAudience ? { targetAudience: trimmedAudience } : {}),
        ...(cleanedLinks.length > 0 ? { links: cleanedLinks } : {}),
        isArchived: formData.isArchived,
      });
    }
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Product" : "Create Product"}
      description={
        isEdit
          ? "Update the product details below. Your changes will be submitted for admin approval."
          : "Enter the details for the new product. Your request will be submitted for admin approval."
      }
      isEdit={isEdit}
      isLoading={isLoading}
      submitLabel={isEdit ? "Submit Update Request" : "Submit Creation Request"}
      onSubmit={handleSubmit}
      className="max-w-lg max-h-[85vh] overflow-y-auto"
    >
      <Field data-invalid={!!formErrors.title}>
        <FieldLabel htmlFor={`product-title-${mode}`}>Title</FieldLabel>
        <Input
          id={`product-title-${mode}`}
          placeholder="e.g. TimeTable Selector"
          value={formData.title}
          onChange={(e) => {
            const title = e.target.value;
            setFormData((prev) => ({
              ...prev,
              title,
              ...(!isEdit && !slugTouched ? { slug: slugify(title) } : {}),
            }));
            clearError("title");
            if (!isEdit && !slugTouched) clearError("slug");
          }}
          disabled={isLoading}
        />
        {formErrors.title && <FieldError>{formErrors.title}</FieldError>}
      </Field>

      <Field data-invalid={!!formErrors.slug}>
        <FieldLabel htmlFor={`product-slug-${mode}`}>Slug</FieldLabel>
        <Input
          id={`product-slug-${mode}`}
          placeholder="e.g. timetable-selector"
          value={formData.slug}
          onChange={(e) => {
            setSlugTouched(true);
            setFormData((prev) => ({ ...prev, slug: e.target.value }));
            clearError("slug");
          }}
          className="font-mono"
          disabled={isLoading}
        />
        {formErrors.slug ? (
          <FieldError>{formErrors.slug}</FieldError>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Lowercase kebab-case URL identifier (unique across active products).
          </p>
        )}
      </Field>

      <Field data-invalid={!!formErrors.description}>
        <FieldLabel htmlFor={`product-description-${mode}`}>
          Description
        </FieldLabel>
        <textarea
          id={`product-description-${mode}`}
          rows={3}
          placeholder="Describe what this product does and how students use it..."
          value={formData.description}
          onChange={(e) => {
            setFormData((prev) => ({ ...prev, description: e.target.value }));
            clearError("description");
          }}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 resize-y"
          disabled={isLoading}
        />
        {formErrors.description && (
          <FieldError>{formErrors.description}</FieldError>
        )}
      </Field>

      <Field>
        <FieldLabel htmlFor={`product-slogan-${mode}`}>
          Slogan (optional)
        </FieldLabel>
        <Input
          id={`product-slogan-${mode}`}
          placeholder="e.g. Plan your perfect semester."
          value={formData.slogan}
          onChange={(e) =>
            setFormData((prev) => ({ ...prev, slogan: e.target.value }))
          }
          disabled={isLoading}
        />
      </Field>

      <Field>
        <FieldLabel htmlFor={`product-audience-${mode}`}>
          Target Audience (optional)
        </FieldLabel>
        <Input
          id={`product-audience-${mode}`}
          placeholder="e.g. U.Porto Academic Community"
          value={formData.targetAudience}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              targetAudience: e.target.value,
            }))
          }
          disabled={isLoading}
        />
      </Field>

      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel>Links (optional)</FieldLabel>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={handleAddLink}
            disabled={isLoading}
          >
            <Plus className="size-3" />
            Add Link
          </Button>
        </div>

        {formData.links.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add social pages, repositories, or technologies used by this
            product.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {formData.links.map((link) => {
              const labelError = formErrors[`links.${link.id}.label`];
              const urlError = formErrors[`links.${link.id}.url`];
              return (
                <div
                  key={link.id}
                  className="flex flex-col gap-2 rounded-lg border bg-muted/20 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Label (e.g. GitHub)"
                      value={link.label}
                      onChange={(e) =>
                        handleLinkChange(link.id, "label", e.target.value)
                      }
                      disabled={isLoading}
                      className="h-8 text-xs flex-1"
                      aria-invalid={!!labelError}
                    />
                    <Select
                      value={link.tag}
                      onValueChange={(value) => {
                        if (value === "Social" || value === "Technology") {
                          handleLinkChange(link.id, "tag", value);
                        }
                      }}
                      disabled={isLoading}
                    >
                      <SelectTrigger
                        size="sm"
                        className="h-8 w-32 text-xs"
                        aria-label="Link tag"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PRODUCT_LINK_TAGS.map((tag) => (
                          <SelectItem key={tag} value={tag}>
                            {tag}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="h-8 w-8 shrink-0 text-rose-500 hover:text-rose-600"
                      onClick={() => handleRemoveLink(link.id)}
                      disabled={isLoading}
                      aria-label="Remove link"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                  {labelError && <FieldError>{labelError}</FieldError>}

                  <Input
                    type="url"
                    placeholder="https://github.com/niaefeup/tts-fe"
                    value={link.url}
                    onChange={(e) =>
                      handleLinkChange(link.id, "url", e.target.value)
                    }
                    disabled={isLoading}
                    className="h-8 text-xs"
                    aria-invalid={!!urlError}
                  />
                  {urlError && <FieldError>{urlError}</FieldError>}
                </div>
              );
            })}
          </div>
        )}
      </Field>

      <div className="flex items-center gap-2 pt-1">
        <Checkbox
          id={`product-archived-${mode}`}
          checked={formData.isArchived}
          disabled={isLoading}
          onCheckedChange={(checked) =>
            setFormData((prev) => ({
              ...prev,
              isArchived: Boolean(checked),
            }))
          }
        />
        <Label
          htmlFor={`product-archived-${mode}`}
          className="text-xs font-medium cursor-pointer"
        >
          Mark product as archived
        </Label>
      </div>
    </FormDialog>
  );
}
