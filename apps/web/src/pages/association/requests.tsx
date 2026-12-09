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
import { Calendar, Check, Clock, Download, Layers, X } from "lucide-react";
import * as React from "react";
import {
  getRequestColumns,
  requestColumnLabels,
} from "@/components/admin/requests/request-columns";
import { RequestDetailDialog } from "@/components/admin/requests/request-detail-dialog";
import { RequestGridCard } from "@/components/admin/requests/request-grid-card";
import {
  getRequestTitle,
  type RequestItem,
} from "@/components/admin/requests/request-types";
import { AssociationNotFound } from "@/components/association/not-found";
import {
  BulkDeleteDialog,
  DeleteDialog,
} from "@/components/common/delete-dialog";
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
import { useAssociationRequests } from "@/hooks/use-association-requests";
import {
  BulkOperationError,
  getErrorMessage,
  toRowSelection,
} from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv-export";

const statusOptions: DataTableFilterOption[] = [
  {
    value: "Pending",
    label: "Pending",
    icon: <Clock className="size-3 text-amber-500" />,
  },
  {
    value: "Approved",
    label: "Approved",
    icon: <Check className="size-3 text-emerald-500" />,
  },
  {
    value: "Rejected",
    label: "Rejected",
    icon: <X className="size-3 text-rose-500" />,
  },
];

const typeOptions: DataTableFilterOption[] = [
  { value: "Event", label: "Event", icon: <Calendar className="size-3" /> },
  { value: "Service", label: "Service", icon: <Layers className="size-3" /> },
];

const actionOptions: DataTableFilterOption[] = [
  { value: "Create", label: "Create" },
  { value: "Update Existing", label: "Update" },
  { value: "Delete Existing", label: "Delete" },
];

function exportRequestsToCsv(requests: RequestItem[]) {
  const filename = `requests-${new Date().toISOString().slice(0, 10)}.csv`;
  const headers = [
    "ID",
    "Resource Title",
    "Type",
    "Action",
    "Requester Name",
    "Status",
    "Rejection Reason",
    "Created At",
    "Reviewed At",
  ];
  const rows = requests.map((r) => [
    r.id,
    getRequestTitle(r),
    r.type,
    r.action,
    r.requestedBy?.name || "",
    r.status,
    r.rejectionReason || "",
    r.createdAt,
    r.reviewedAt || "",
  ]);
  downloadCsv(filename, headers, rows);
}

export function AssociationRequestsPage() {
  const association = useActiveAssociation();
  const {
    requests,
    isLoading,
    isError,
    error,
    deleteRequestMutation,
    bulkDeleteRequestsMutation,
  } = useAssociationRequests(association?.id);

  const [viewMode, setViewMode] = React.useState<ViewMode>("list");
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "createdAt", desc: true },
  ]);
  const [statusFilter, setStatusFilter] = React.useState<string[]>([]);
  const [typeFilter, setTypeFilter] = React.useState<string[]>([]);
  const [actionFilter, setActionFilter] = React.useState<string[]>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [globalFilter, setGlobalFilter] = React.useState("");

  const [selectedRequest, setSelectedRequest] =
    React.useState<RequestItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = React.useState(false);

  const handleOpenDetail = React.useCallback((request: RequestItem) => {
    setSelectedRequest(request);
    setIsDetailOpen(true);
  }, []);

  const handleOpenDelete = React.useCallback((request: RequestItem) => {
    setSelectedRequest(request);
    setIsDeleteOpen(true);
  }, []);

  const columns = React.useMemo(
    () =>
      getRequestColumns({
        onViewDetails: handleOpenDetail,
        onDelete: handleOpenDelete,
      }),
    [handleOpenDetail, handleOpenDelete],
  );

  const table = useReactTable({
    data: requests,
    columns,
    getRowId: (row) => row.id,
    autoResetPageIndex: false,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _columnId, filterValue: string) => {
      const q = filterValue.toLowerCase().trim();
      if (!q) return true;
      const r = row.original;
      return [
        getRequestTitle(r),
        r.requestedBy?.name,
        r.requestedBy?.email,
        r.rejectionReason,
        r.type,
        r.action,
      ].some((field) => field?.toLowerCase().includes(q));
    },
    initialState: { pagination: { pageIndex: 0, pageSize: 12 } },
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

  const applyFilter =
    (columnId: string, setValues: (values: string[]) => void) =>
    (values: string[]) => {
      setValues(values);
      table
        .getColumn(columnId)
        ?.setFilterValue(values.length ? values : undefined);
      table.setPageIndex(0);
    };

  const selectedRequests = table
    .getFilteredRowModel()
    .rows.filter((row) => row.getIsSelected())
    .map((row) => row.original);

  const isFiltered =
    globalFilter ||
    statusFilter.length > 0 ||
    typeFilter.length > 0 ||
    actionFilter.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Requests"
        viewModeToggle={
          <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
        }
        search={
          <SearchInput
            placeholder="Search requests..."
            value={globalFilter}
            onChange={(value) => {
              setGlobalFilter(value);
              table.setPageIndex(0);
            }}
          />
        }
        actions={
          <>
            {viewMode === "list" && (
              <DataTableColumnToggle
                table={table}
                columnLabels={requestColumnLabels}
              />
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-8 gap-1.5 text-xs font-normal border-input"
              onClick={() =>
                exportRequestsToCsv(
                  table.getFilteredRowModel().rows.map((row) => row.original),
                )
              }
              disabled={requests.length === 0}
            >
              <Download className="size-3.5" />
              Download CSV
            </Button>
          </>
        }
        filters={
          <>
            <DataTableFilter
              title="Status"
              pluralTitle="Statuses"
              options={statusOptions}
              selectedValues={statusFilter}
              onSelectedValuesChange={applyFilter("status", setStatusFilter)}
            />
            <DataTableFilter
              title="Type"
              pluralTitle="Types"
              options={typeOptions}
              selectedValues={typeFilter}
              onSelectedValuesChange={applyFilter("title", setTypeFilter)}
            />
            <DataTableFilter
              title="Action"
              pluralTitle="Actions"
              options={actionOptions}
              selectedValues={actionFilter}
              onSelectedValuesChange={applyFilter("action", setActionFilter)}
            />
          </>
        }
      />

      <DataTableView
        table={table}
        viewMode={viewMode}
        isLoading={isLoading}
        loadingMessage="Loading requests..."
        isError={isError}
        errorTitle="Failed to load requests"
        errorMessage={getErrorMessage(error)}
        emptyTitle="No requests found"
        emptyDescription={
          isFiltered
            ? "Try adjusting your filters or search term to see more requests."
            : "Changes you make to services and events show up here while an admin reviews them."
        }
        renderGrid={(t) => (
          <GridView
            table={t}
            renderCard={(
              request: RequestItem,
              { isSelected, onSelectChange },
            ) => (
              <RequestGridCard
                key={request.id}
                request={request}
                isSelected={isSelected}
                onSelectChange={onSelectChange}
                onViewDetails={handleOpenDetail}
                onDelete={handleOpenDelete}
              />
            )}
          />
        )}
      />

      <BulkActions
        selectedCount={selectedRequests.length}
        entityLabel="request"
        entityPluralLabel="requests"
        onExport={() => exportRequestsToCsv(selectedRequests)}
        onDelete={() => setIsBulkDeleteOpen(true)}
        onClear={() => setRowSelection({})}
      />

      <RequestDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        request={selectedRequest}
        associationId={association.id}
      />

      <DeleteDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        entityName="Request"
        itemName={
          selectedRequest ? getRequestTitle(selectedRequest) : undefined
        }
        isLoading={deleteRequestMutation.isPending}
        onConfirm={() => {
          if (!selectedRequest) return;
          deleteRequestMutation.mutate(selectedRequest.id, {
            onSuccess: () => {
              setIsDeleteOpen(false);
              setSelectedRequest(null);
            },
          });
        }}
      />

      <BulkDeleteDialog
        open={isBulkDeleteOpen}
        onOpenChange={setIsBulkDeleteOpen}
        selectedCount={selectedRequests.length}
        entityLabel="request"
        isLoading={bulkDeleteRequestsMutation.isPending}
        onConfirm={() => {
          bulkDeleteRequestsMutation.mutate(
            selectedRequests.map((r) => r.id),
            {
              onSuccess: () => {
                setIsBulkDeleteOpen(false);
                setRowSelection({});
              },
              onError: (err) => {
                if (err instanceof BulkOperationError) {
                  setIsBulkDeleteOpen(false);
                  setRowSelection(toRowSelection(err.failedIds));
                }
              },
            },
          );
        }}
      />
    </div>
  );
}

export default AssociationRequestsPage;
