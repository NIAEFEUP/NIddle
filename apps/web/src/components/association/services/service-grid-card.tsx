import {
  BookOpen,
  CalendarClock,
  Edit2,
  GraduationCap,
  Mail,
  Phone,
  Trash2,
} from "lucide-react";
import { ServiceStatusBadge } from "@/components/association/services/service-status-badge";
import { InitialsAvatar } from "@/components/common/initials-avatar";
import { GridCard } from "@/components/data-table/grid-card";
import { Button } from "@/components/ui/button";
import type { ServiceTableRow } from "@/hooks/use-association-services";
import { getInitials } from "@/lib/utils";

export interface ServiceGridCardProps {
  service: ServiceTableRow;
  isSelected?: boolean;
  onSelectChange?: (selected: boolean) => void;
  onEdit: (service: ServiceTableRow) => void;
  onDelete: (service: ServiceTableRow) => void;
}

export function ServiceGridCard({
  service,
  isSelected = false,
  onSelectChange,
  onEdit,
  onDelete,
}: ServiceGridCardProps) {
  const initials = getInitials(service.name, "S");
  const scheduleCount = service.schedule?.length ?? 0;
  const isActionDisabled =
    Boolean(service.isPendingCreate) || service.status === "Pending Deletion";

  return (
    <GridCard
      avatar={<InitialsAvatar initials={initials} size="md" />}
      title={service.name}
      subtitle={service.location || "No location"}
      badge={<ServiceStatusBadge status={service.status} />}
      isSelected={isSelected}
      onSelectChange={onSelectChange}
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs"
            disabled={isActionDisabled}
            onClick={() => onEdit(service)}
          >
            <Edit2 className="size-3.5 mr-1.5" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 flex-1 text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50/10"
            disabled={isActionDisabled}
            onClick={() => onDelete(service)}
          >
            <Trash2 className="size-3.5 mr-1.5" />
            Delete
          </Button>
        </>
      }
    >
      <div className="flex justify-between items-center gap-2">
        <span className="text-muted-foreground">Affiliation:</span>
        {service.faculty ? (
          <div className="flex items-center gap-1 font-medium text-foreground truncate">
            <GraduationCap className="size-3 text-muted-foreground shrink-0" />
            <span className="truncate">
              {service.faculty.acronym || service.faculty.name}
            </span>
          </div>
        ) : service.course ? (
          <div className="flex items-center gap-1 font-medium text-foreground truncate">
            <BookOpen className="size-3 text-muted-foreground shrink-0" />
            <span className="truncate">
              {service.course.acronym || service.course.name}
            </span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </div>

      {service.email && (
        <div className="flex justify-between items-center gap-2">
          <span className="text-muted-foreground">Email:</span>
          <div className="flex items-center gap-1 font-medium text-foreground truncate">
            <Mail className="size-3 text-muted-foreground shrink-0" />
            <span className="truncate">{service.email}</span>
          </div>
        </div>
      )}

      {service.phoneNumber && (
        <div className="flex justify-between items-center gap-2">
          <span className="text-muted-foreground">Phone:</span>
          <div className="flex items-center gap-1 font-medium text-foreground">
            <Phone className="size-3 text-muted-foreground shrink-0" />
            <span>{service.phoneNumber}</span>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center gap-2">
        <span className="text-muted-foreground">Schedule:</span>
        <div className="flex items-center gap-1 font-medium text-foreground">
          <CalendarClock className="size-3 text-muted-foreground shrink-0" />
          <span>
            {scheduleCount} {scheduleCount === 1 ? "slot" : "slots"}
          </span>
        </div>
      </div>
    </GridCard>
  );
}
