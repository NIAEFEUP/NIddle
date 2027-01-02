import {
  type ColumnFiltersState,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type RowSelectionState,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table";
import { Download, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { AssociationNotFound } from "@/components/association/not-found";
import {
  getProductColumns,
  productColumnLabels,
} from "@/components/association/products/product-columns";
import { ProductFormDialog } from "@/components/association/products/product-form-dialog";
import { ProductGridCard } from "@/components/association/products/product-grid-card";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { SearchInput } from "@/components/common/search-input";
import { BulkActions } from "@/components/data-table/bulk-actions";
import { DataTableColumnToggle } from "@/components/data-table/data-table-column-toggle";
import {
  DataTableFilter,
  type DataTableFilterOption,
} from "@/components/data-table/data-table-filter";
import { DataTableView } from "@/components/data-table/data-table-view";
import { GridView } from "@/components/data-table/grid-view";
import {
  type ViewMode,
  ViewModeToggle,
} from "@/components/data-table/view-mode-toggle";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useActiveAssociation } from "@/hooks/use-active-association";
import {
  type Product,
  type ProductFormData,
  useAssociationProducts,
} from "@/hooks/use-association-products";
import {
  BulkOperationError,
  getErrorMessage,
  toRowSelection,
} from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv-export";

const STATUS_FILTER_OPTIONS: DataTableFilterOption[] = [
  { value: "active", label: "Active", initials: "AC" },
  { value: "archived", label: "Archived", initials: "AR" },
];

function exportProductsToCsv(productsList: Product[], filename: string) {
  const headers = [
    "ID",
    "Title",
    "Slug",
    "Slogan",
    "Description",
    "Target Audience",
    "Status",
    "Links",
  ];
  const rows = productsList.map((product) => {
    const linksStr = (product.links ?? [])
      .map((link) => `${link.label} (${link.tag}): ${link.url}`)
      .join("; ");
    return [
      product.id,
      product.title,
      product.slug,
      product.slogan ?? "",
      product.description,
      product.targetAudience ?? "",
      product.isArchived ? "Archived" : "Active",
      linksStr,
    ];
  });
  downloadCsv(filename, headers, rows);
}

export function AssociationProductsPage() {
  const association = useActiveAssociation();
  const {
    products,
    isLoading,
    isError,
    error,
    createProductMutation,
    updateProductMutation,
    deleteProductMutation,
    bulkDeleteProductsMutation,
  } = useAssociationProducts(association?.id);

  const [statusFilter, setStatusFilter] = React.useState<string[]>([]);
  const [viewMode, setViewMode] = React.useState<ViewMode>("list");

  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "title", desc: false },
  ]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [globalFilter, setGlobalFilter] = React.useState("");

  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [isEditOpen, setIsEditOpen] = React.useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = React.useState(false);
  const [isBulkRemoveOpen, setIsBulkRemoveOpen] = React.useState(false);
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(
    null,
  );

  const prevAssociationIdRef = React.useRef(association?.id);

  React.useEffect(() => {
    if (prevAssociationIdRef.current !== association?.id) {
      prevAssociationIdRef.current = association?.id;
      setRowSelection({});
      setSelectedProduct(null);
      setIsCreateOpen(false);
      setIsEditOpen(false);
      setIsRemoveOpen(false);
      setIsBulkRemoveOpen(false);
    }
  }, [association?.id]);

  const handleOpenCreate = React.useCallback(() => {
    setIsCreateOpen(true);
  }, []);

  const handleOpenEdit = React.useCallback((product: Product) => {
    setSelectedProduct(product);
    setIsEditOpen(true);
  }, []);

  const handleOpenRemove = React.useCallback((product: Product) => {
    setSelectedProduct(product);
    setIsRemoveOpen(true);
  }, []);

  const columns = React.useMemo(
    () =>
      getProductColumns({
        onEdit: handleOpenEdit,
        onDelete: handleOpenRemove,
      }),
    [handleOpenEdit, handleOpenRemove],
  );

  const table = useReactTable({
    data: products,
    columns,
    autoResetPageIndex: false,
    getRowId: (row) => String(row.id),
    globalFilterFn: (row, _columnId, filterValue) => {
      const query = String(filterValue ?? "")
        .toLowerCase()
        .trim();
      if (!query) return true;
      const product = row.original;
      return (
        product.title.toLowerCase().includes(query) ||
        product.slug.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        (product.slogan ?? "").toLowerCase().includes(query) ||
        (product.targetAudience ?? "").toLowerCase().includes(query)
      );
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    initialState: {
      sorting: [{ id: "title", desc: false }],
      pagination: {
        pageIndex: 0,
        pageSize: 12,
      },
    },
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
  });

  if (!association) {
    return <AssociationNotFound />;
  }

  const handleSearchChange = (value: string) => {
    setGlobalFilter(value);
    table.setPageIndex(0);
  };

  const handleStatusFilterChange = (values: string[]) => {
    setStatusFilter(values);
    table.getColumn("isArchived")?.setFilterValue(values);
    table.setPageIndex(0);
  };

  const handleCreateSubmit = (formData: ProductFormData) => {
    createProductMutation.mutate(formData, {
      onSuccess: () => {
        setIsCreateOpen(false);
      },
    });
  };

  const handleEditSubmit = (formData: ProductFormData) => {
    if (!selectedProduct) return;

    updateProductMutation.mutate(
      { id: selectedProduct.id, payload: formData },
      {
        onSuccess: () => {
          setIsEditOpen(false);
          setSelectedProduct(null);
        },
      },
    );
  };

  const handleRemoveConfirm = () => {
    if (!selectedProduct) return;

    deleteProductMutation.mutate(selectedProduct.id, {
      onSuccess: () => {
        setIsRemoveOpen(false);
        setSelectedProduct(null);
      },
    });
  };

  const selectedRows = table
    .getFilteredRowModel()
    .rows.filter((row) => row.getIsSelected());
  const selectedProducts = selectedRows.map((row) => row.original);
  const selectedCount = selectedProducts.length;

  const handleBulkRemoveConfirm = () => {
    const ids = selectedProducts.map((p) => p.id);
    if (ids.length === 0) return;

    bulkDeleteProductsMutation.mutate(ids, {
      onSuccess: () => {
        setIsBulkRemoveOpen(false);
        table.resetRowSelection();
      },
      onError: (err) => {
        if (err instanceof BulkOperationError) {
          setIsBulkRemoveOpen(false);
          setRowSelection(toRowSelection(err.failedIds));
        }
      },
    });
  };

  const handleExportSelected = () => {
    if (selectedProducts.length === 0) return;
    exportProductsToCsv(
      selectedProducts,
      `products_selected_${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  const handleClearSelection = () => {
    table.resetRowSelection();
  };

  const handleDownloadCSV = () => {
    const filteredProducts = table
      .getFilteredRowModel()
      .rows.map((row) => row.original);
    exportProductsToCsv(
      filteredProducts,
      `products_export_${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Products"
        viewModeToggle={
          <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
        }
        search={
          <SearchInput
            placeholder="Search Products"
            value={globalFilter}
            onChange={handleSearchChange}
          />
        }
        actions={
          <>
            {viewMode === "list" && (
              <DataTableColumnToggle
                table={table}
                columnLabels={productColumnLabels}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs font-normal border-input"
              onClick={handleDownloadCSV}
            >
              <Download className="size-3.5" />
              Download CSV
            </Button>
            <Button
              size="sm"
              className="h-8 gap-1.5 text-xs font-medium"
              onClick={handleOpenCreate}
            >
              <Plus className="size-3.5" />
              New Product
            </Button>
          </>
        }
        filters={
          <DataTableFilter
            title="Status"
            pluralTitle="Statuses"
            options={STATUS_FILTER_OPTIONS}
            selectedValues={statusFilter}
            onSelectedValuesChange={handleStatusFilterChange}
          />
        }
      />

      <DataTableView
        table={table}
        viewMode={viewMode}
        isLoading={isLoading}
        loadingMessage="Loading products..."
        isError={isError}
        errorTitle="Failed to load products"
        errorMessage={getErrorMessage(error)}
        emptyTitle="No products found"
        emptyDescription="Create a new product or try resetting your filters."
        renderGrid={(t) => (
          <GridView
            table={t}
            renderCard={(product, { isSelected, onSelectChange }) => (
              <ProductGridCard
                product={product}
                isSelected={isSelected}
                onSelectChange={onSelectChange}
                onEdit={handleOpenEdit}
                onDelete={handleOpenRemove}
              />
            )}
          />
        )}
      />

      <BulkActions
        selectedCount={selectedCount}
        entityLabel="product"
        entityPluralLabel="products"
        onExport={handleExportSelected}
        onClear={handleClearSelection}
      >
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setIsBulkRemoveOpen(true)}
        >
          <Trash2 />
          Request Removal
        </Button>
      </BulkActions>

      <ProductFormDialog
        mode="create"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        isLoading={createProductMutation.isPending}
        onSubmit={handleCreateSubmit}
      />

      <ProductFormDialog
        mode="edit"
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        product={selectedProduct}
        isLoading={updateProductMutation.isPending}
        onSubmit={handleEditSubmit}
      />

      <ConfirmDialog
        open={isRemoveOpen}
        onOpenChange={setIsRemoveOpen}
        title="Request Product Removal"
        description={
          <>
            Are you sure you want to request the removal of{" "}
            <span className="font-semibold text-foreground">
              {selectedProduct?.title}
            </span>
            ? This request will be reviewed by an administrator before the
            product is removed.
          </>
        }
        confirmLabel="Submit Removal Request"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={deleteProductMutation.isPending}
        loadingLabel="Submitting..."
        onConfirm={handleRemoveConfirm}
      />

      <ConfirmDialog
        open={isBulkRemoveOpen}
        onOpenChange={setIsBulkRemoveOpen}
        title={`Request Removal of ${selectedCount} ${selectedCount === 1 ? "Product" : "Products"}`}
        description={
          <>
            Are you sure you want to request the removal of{" "}
            <span className="font-semibold text-foreground">
              {selectedCount} selected{" "}
              {selectedCount === 1 ? "product" : "products"}
            </span>
            ? Each removal request will be reviewed by an administrator.
          </>
        }
        confirmLabel={`Request Removal (${selectedCount})`}
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={bulkDeleteProductsMutation.isPending}
        loadingLabel="Submitting..."
        onConfirm={handleBulkRemoveConfirm}
      />
    </div>
  );
}

export default AssociationProductsPage;
