import type { ColumnDef } from "@tanstack/react-table";
import {
  BookOpen,
  CalendarClock,
  Edit2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Trash2,
} from "lucide-react";
import { ServiceStatusBadge } from "@/components/association/services/service-status-badge";
import {
  DataTableEntityCell,
  DataTableSortableHeader,
  getSelectColumn,
} from "@/components/data-table/data-table-column-helpers";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ServiceTableRow } from "@/hooks/use-association-services";
import { getInitials } from "@/lib/utils";

export const serviceColumnLabels: Record<string, string> = {
  name: "Service",
  location: "Location",
  contact: "Contact",
  affiliation: "Faculty / Course",
  schedule: "Schedule",
  status: "Status",
};

export interface GetServiceColumnsProps {
  onEdit: (service: ServiceTableRow) => void;
  onDelete: (service: ServiceTableRow) => void;
}

export function getServiceColumns({
  onEdit,
  onDelete,
}: GetServiceColumnsProps): ColumnDef<ServiceTableRow>[] {
  return [
    getSelectColumn<ServiceTableRow>(),
    {
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Service" />
      ),
      cell: ({ row }) => {
        const name = row.original.name;
        const initials = getInitials(name, "S");
        return <DataTableEntityCell name={name} initials={initials} />;
      },
    },
    {
      accessorKey: "location",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Location" />
      ),
      cell: ({ row }) => {
        const location = row.original.location;
        if (!location) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }
        return (
          <div className="flex items-center gap-1.5 text-xs text-foreground">
            <MapPin className="size-3.5 text-muted-foreground shrink-0" />
            <span>{location}</span>
          </div>
        );
      },
    },
    {
      id: "contact",
      accessorFn: (row) =>
        [row.email, row.phoneNumber].filter(Boolean).join(" "),
      header: "Contact",
      cell: ({ row }) => {
        const { email, phoneNumber } = row.original;
        if (!email && !phoneNumber) {
          return <span className="text-xs text-muted-foreground">—</span>;
        }
        return (
          <div className="flex flex-col gap-0.5 text-xs">
            {email && (
              <div className="flex items-center gap-1.5 text-foreground">
                <Mail className="size-3 text-muted-foreground shrink-0" />
                <span className="truncate max-w-44">{email}</span>
              </div>
            )}
            {phoneNumber && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-3 shrink-0" />
                <span>{phoneNumber}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      id: "affiliation",
      accessorFn: (row) =>
        row.faculty
          ? row.faculty.acronym || row.faculty.name
          : row.course
            ? row.course.acronym || row.course.name
            : "",
      header: "Faculty / Course",
      cell: ({ row }) => {
        const { faculty, course } = row.original;
        if (faculty) {
          return (
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <GraduationCap className="size-3.5 text-muted-foreground shrink-0" />
              <span>{faculty.acronym || faculty.name}</span>
            </div>
          );
        }
        if (course) {
          return (
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <BookOpen className="size-3.5 text-muted-foreground shrink-0" />
              <span>{course.acronym || course.name}</span>
            </div>
          );
        }
        return <span className="text-xs text-muted-foreground">—</span>;
      },
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        const values = Array.isArray(filterValue) ? filterValue : [filterValue];
        if (values.length === 0 || values.includes("all")) return true;

        const facultyKey = row.original.faculty
          ? `faculty:${row.original.faculty.id}`
          : null;
        const courseKey = row.original.course
          ? `course:${row.original.course.id}`
          : null;

        return values.some((v) => v === facultyKey || v === courseKey);
      },
    },
    {
      id: "schedule",
      header: "Schedule",
      cell: ({ row }) => {
        const schedule = row.original.schedule || [];
        if (schedule.length === 0) {
          return <span className="text-xs text-muted-foreground">None</span>;
        }
        const summary = `${schedule.length} ${schedule.length === 1 ? "slot" : "slots"}`;
        return (
          <Tooltip>
            <TooltipTrigger
              render={
                <div className="inline-flex items-center gap-1.5 text-xs text-foreground cursor-default">
                  <CalendarClock className="size-3.5 text-muted-foreground shrink-0" />
                  <span>{summary}</span>
                </div>
              }
            />
            <TooltipContent className="max-w-xs">
              <div className="flex flex-col gap-1 text-xs">
                {schedule.map((slot) => (
                  <div
                    key={
                      slot.id ??
                      `${slot.dayOfWeek}-${slot.startTime}-${slot.endTime}`
                    }
                    className="flex justify-between gap-3 font-mono"
                  >
                    <span className="font-semibold">{slot.dayOfWeek}:</span>
                    <span>
                      {slot.startTime.slice(0, 5)} – {slot.endTime.slice(0, 5)}
                    </span>
                  </div>
                ))}
              </div>
            </TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <DataTableSortableHeader column={column} title="Status" />
      ),
      cell: ({ row }) => <ServiceStatusBadge status={row.original.status} />,
      filterFn: (row, _columnId, filterValue) => {
        if (!filterValue || filterValue === "all") return true;
        const values = Array.isArray(filterValue) ? filterValue : [filterValue];
        if (values.length === 0 || values.includes("all")) return true;
        return values.includes(row.original.status);
      },
    },
    {
      id: "actions",
      cell: ({ row }) => {
        const service = row.original;
        const isPendingCreate = Boolean(service.isPendingCreate);
        const isPendingDeletion = service.status === "Pending Deletion";

        return (
          <div className="flex justify-end gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-xs"
                    className="h-7 w-7"
                    disabled={isPendingCreate || isPendingDeletion}
                    onClick={() => onEdit(service)}
                    aria-label="Edit service"
                  >
                    <Edit2 className="size-3" />
                  </Button>
                }
              />
              <TooltipContent>
                {isPendingCreate
                  ? "Awaiting admin approval for creation"
                  : isPendingDeletion
                    ? "Deletion request pending"
                    : "Request service edit"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-xs"
                    className="h-7 w-7 text-rose-500 hover:text-rose-600 hover:bg-rose-50/10"
                    disabled={isPendingCreate || isPendingDeletion}
                    onClick={() => onDelete(service)}
                    aria-label="Delete service"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                }
              />
              <TooltipContent>
                {isPendingCreate
                  ? "Awaiting admin approval for creation"
                  : isPendingDeletion
                    ? "Deletion request already pending"
                    : "Request service deletion"}
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
      enableSorting: false,
      enableHiding: false,
    },
  ];
}
