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
import { Download, Plus } from "lucide-react";
import * as React from "react";
import { AssociationNotFound } from "@/components/association/not-found";
import {
  getServiceColumns,
  serviceColumnLabels,
} from "@/components/association/services/service-columns";
import { ServiceFormDialog } from "@/components/association/services/service-form-dialog";
import { ServiceGridCard } from "@/components/association/services/service-grid-card";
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
  type ServiceFormData,
  type ServiceTableRow,
  useAssociationServices,
} from "@/hooks/use-association-services";
import {
  BulkOperationError,
  getErrorMessage,
  toRowSelection,
} from "@/lib/api-client";
import { downloadCsv } from "@/lib/csv-export";
import { getInitials } from "@/lib/utils";

const STATUS_FILTER_OPTIONS: DataTableFilterOption[] = [
  { value: "Active", label: "Active" },
  { value: "Pending Creation", label: "Pending Creation" },
  { value: "Pending Update", label: "Pending Update" },
  { value: "Pending Deletion", label: "Pending Deletion" },
];

function exportServicesToCsv(
  servicesList: ServiceTableRow[],
  filename: string,
) {
  const headers = [
    "ID",
    "Name",
    "Location",
    "Email",
    "Phone Number",
    "Affiliation",
    "Schedule",
    "Status",
  ];
  const rows = servicesList.map((s) => {
    const affiliation = s.faculty
      ? s.faculty.acronym || s.faculty.name
      : s.course
        ? s.course.acronym || s.course.name
        : "";
    const scheduleStr = (s.schedule || [])
      .map(
        (slot) =>
          `${slot.dayOfWeek} ${slot.startTime.slice(0, 5)}-${slot.endTime.slice(0, 5)}`,
      )
      .join("; ");
    return [
      s.id,
      s.name,
      s.location || "",
      s.email || "",
      s.phoneNumber || "",
      affiliation,
      scheduleStr,
      s.status,
    ];
  });
  downloadCsv(filename, headers, rows);
}

export function AssociationServicesPage() {
  const association = useActiveAssociation();
  const {
    serviceRows,
    faculties,
    courses,
    isLoading,
    isError,
    error,
    createServiceRequestMutation,
    updateServiceRequestMutation,
    deleteServiceRequestMutation,
    bulkDeleteServiceRequestsMutation,
  } = useAssociationServices(association?.id);

  const [viewMode, setViewMode] = React.useState<ViewMode>("list");
  const [statusFilter, setStatusFilter] = React.useState<string[]>([]);
  const [affiliationFilter, setAffiliationFilter] = React.useState<string[]>(
    [],
  );

  const affiliationOptions: DataTableFilterOption[] = React.useMemo(() => {
    const facultyOpts: DataTableFilterOption[] = faculties.map((faculty) => ({
      value: `faculty:${faculty.id}`,
      label: faculty.acronym || faculty.name,
      description:
        faculty.acronym && faculty.name && faculty.acronym !== faculty.name
          ? `Faculty · ${faculty.name}`
          : "Faculty",
      initials: getInitials(faculty.acronym || faculty.name, "F"),
    }));
    const courseOpts: DataTableFilterOption[] = courses.map((course) => ({
      value: `course:${course.id}`,
      label: course.acronym || course.name,
      description:
        course.acronym && course.name && course.acronym !== course.name
          ? `Course · ${course.name}`
          : "Course",
      initials: getInitials(course.acronym || course.name, "C"),
    }));
    return [...facultyOpts, ...courseOpts];
  }, [faculties, courses]);

  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "name", desc: false },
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
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = React.useState(false);
  const [selectedService, setSelectedService] =
    React.useState<ServiceTableRow | null>(null);

  const handleOpenCreate = React.useCallback(() => {
    setIsCreateOpen(true);
  }, []);

  const handleOpenEdit = React.useCallback((service: ServiceTableRow) => {
    setSelectedService(service);
    setIsEditOpen(true);
  }, []);

  const handleOpenDelete = React.useCallback((service: ServiceTableRow) => {
    setSelectedService(service);
    setIsDeleteOpen(true);
  }, []);

  const columns = React.useMemo(
    () =>
      getServiceColumns({
        onEdit: handleOpenEdit,
        onDelete: handleOpenDelete,
      }),
    [handleOpenEdit, handleOpenDelete],
  );

  const table = useReactTable({
    data: serviceRows,
    columns,
    autoResetPageIndex: false,
    getRowId: (service) => String(service.id),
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
      sorting: [{ id: "name", desc: false }],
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
    table.getColumn("status")?.setFilterValue(values);
    table.setPageIndex(0);
  };

  const handleAffiliationFilterChange = (values: string[]) => {
    setAffiliationFilter(values);
    table.getColumn("affiliation")?.setFilterValue(values);
    table.setPageIndex(0);
  };

  const handleCreateSubmit = (formData: ServiceFormData) => {
    createServiceRequestMutation.mutate(formData, {
      onSuccess: () => {
        setIsCreateOpen(false);
      },
    });
  };

  const handleEditSubmit = (formData: ServiceFormData) => {
    if (!selectedService || selectedService.isPendingCreate) return;

    updateServiceRequestMutation.mutate(
      { id: selectedService.id, payload: formData },
      {
        onSuccess: () => {
          setIsEditOpen(false);
          setSelectedService(null);
        },
      },
    );
  };

  const handleDeleteConfirm = () => {
    if (!selectedService || selectedService.isPendingCreate) return;

    deleteServiceRequestMutation.mutate(selectedService.id, {
      onSuccess: () => {
        setIsDeleteOpen(false);
        setSelectedService(null);
      },
    });
  };

  const selectedRows = table
    .getFilteredRowModel()
    .rows.filter((row) => row.getIsSelected());
  const selectedServices = selectedRows.map((row) => row.original);
  const selectedCount = selectedServices.length;
  const deletableSelectedServices = selectedServices.filter(
    (s) => !s.isPendingCreate && s.status !== "Pending Deletion",
  );

  const handleBulkDeleteConfirm = () => {
    const ids = deletableSelectedServices.map((s) => s.id);
    if (ids.length === 0) return;

    bulkDeleteServiceRequestsMutation.mutate(ids, {
      onSuccess: () => {
        setIsBulkDeleteOpen(false);
        table.resetRowSelection();
      },
      onError: (err) => {
        if (err instanceof BulkOperationError) {
          setIsBulkDeleteOpen(false);
          setRowSelection(toRowSelection(err.failedIds));
        }
      },
    });
  };

  const handleExportSelected = () => {
    if (selectedServices.length === 0) return;
    exportServicesToCsv(
      selectedServices,
      `services_selected_${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  const handleClearSelection = () => {
    table.resetRowSelection();
  };

  const handleDownloadCSV = () => {
    const filteredServices = table
      .getFilteredRowModel()
      .rows.map((row) => row.original);
    exportServicesToCsv(
      filteredServices,
      `services_export_${new Date().toISOString().slice(0, 10)}.csv`,
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Services"
        viewModeToggle={
          <ViewModeToggle viewMode={viewMode} onViewModeChange={setViewMode} />
        }
        search={
          <SearchInput
            placeholder="Search Services"
            value={globalFilter}
            onChange={handleSearchChange}
          />
        }
        actions={
          <>
            {viewMode === "list" && (
              <DataTableColumnToggle
                table={table}
                columnLabels={serviceColumnLabels}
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
              New Service
            </Button>
          </>
        }
        filters={
          <>
            <DataTableFilter
              title="Status"
              pluralTitle="Statuses"
              options={STATUS_FILTER_OPTIONS}
              selectedValues={statusFilter}
              onSelectedValuesChange={handleStatusFilterChange}
            />
            <DataTableFilter
              title="Affiliation"
              pluralTitle="Affiliations"
              options={affiliationOptions}
              selectedValues={affiliationFilter}
              onSelectedValuesChange={handleAffiliationFilterChange}
            />
          </>
        }
      />

      <DataTableView
        table={table}
        viewMode={viewMode}
        isLoading={isLoading}
        loadingMessage="Loading services..."
        isError={isError}
        errorTitle="Failed to load services"
        errorMessage={getErrorMessage(error)}
        emptyTitle="No services found"
        emptyDescription="Try resetting your filters or create a new service request."
        renderGrid={(t) => (
          <GridView
            table={t}
            renderCard={(service, { isSelected, onSelectChange }) => (
              <ServiceGridCard
                service={service}
                isSelected={isSelected}
                onSelectChange={onSelectChange}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
              />
            )}
          />
        )}
      />

      <BulkActions
        selectedCount={selectedCount}
        entityLabel="service"
        entityPluralLabel="services"
        onExport={handleExportSelected}
        onDelete={
          deletableSelectedServices.length > 0
            ? () => setIsBulkDeleteOpen(true)
            : undefined
        }
        onClear={handleClearSelection}
      />

      <ServiceFormDialog
        mode="create"
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        faculties={faculties}
        courses={courses}
        isLoading={createServiceRequestMutation.isPending}
        onSubmit={handleCreateSubmit}
      />

      <ServiceFormDialog
        mode="edit"
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        service={selectedService}
        faculties={faculties}
        courses={courses}
        isLoading={updateServiceRequestMutation.isPending}
        onSubmit={handleEditSubmit}
      />

      <ConfirmDialog
        open={isDeleteOpen}
        onOpenChange={setIsDeleteOpen}
        title="Request Service Deletion"
        description={
          <>
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">
              {selectedService?.name}
            </span>
            ? A deletion request will be created and sent to an admin for
            approval before the service is removed. You can check active
            requests in the requests page or in the status column.
          </>
        }
        confirmLabel="Submit Delete Request"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={deleteServiceRequestMutation.isPending}
        loadingLabel="Submitting..."
        onConfirm={handleDeleteConfirm}
      />

      <ConfirmDialog
        open={isBulkDeleteOpen}
        onOpenChange={setIsBulkDeleteOpen}
        title={`Request Deletion of ${deletableSelectedServices.length} ${
          deletableSelectedServices.length === 1 ? "Service" : "Services"
        }`}
        description={
          <>
            Are you sure you want to request deletion for{" "}
            <span className="font-semibold text-foreground">
              {deletableSelectedServices.length} selected{" "}
              {deletableSelectedServices.length === 1 ? "service" : "services"}
            </span>
            ? Deletion requests will be created and sent to an admin for
            approval. You can check active requests in the requests page or in
            the status column.
          </>
        }
        confirmLabel="Submit Delete Requests"
        cancelLabel="Cancel"
        variant="destructive"
        isLoading={bulkDeleteServiceRequestsMutation.isPending}
        loadingLabel="Submitting..."
        onConfirm={handleBulkDeleteConfirm}
      />
    </div>
  );
}

export default AssociationServicesPage;
