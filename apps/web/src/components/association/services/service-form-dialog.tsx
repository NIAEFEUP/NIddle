import { ChevronsUpDown, Info, Plus, Search, Trash2 } from "lucide-react";
import * as React from "react";
import { FormDialog } from "@/components/common/form-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  normalizeSchedule,
  type ScheduleSlot,
  type Service,
  type ServiceCourse,
  type ServiceFaculty,
  type ServiceFormData,
} from "@/hooks/use-association-services";
import { getInitials } from "@/lib/utils";

export interface ServiceFormDialogProps {
  mode: "create" | "edit";
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: Service | null;
  faculties: ServiceFaculty[];
  courses: ServiceCourse[];
  isLoading: boolean;
  onSubmit: (formData: ServiceFormData) => void;
}

type AffiliationType = "faculty" | "course";

interface FormScheduleSlot extends ScheduleSlot {
  _key: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function withSlotKeys(slots: ScheduleSlot[]): FormScheduleSlot[] {
  return slots.map((slot) => ({
    ...slot,
    _key: slot.id ?? crypto.randomUUID(),
  }));
}

export function ServiceFormDialog({
  mode,
  open,
  onOpenChange,
  service,
  faculties,
  courses,
  isLoading,
  onSubmit,
}: ServiceFormDialogProps) {
  const isEdit = mode === "edit";

  const [name, setName] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [affiliationType, setAffiliationType] =
    React.useState<AffiliationType>("faculty");
  const [facultyId, setFacultyId] = React.useState("");
  const [courseId, setCourseId] = React.useState("");
  const [schedule, setSchedule] = React.useState<FormScheduleSlot[]>([]);
  const [affiliationSearch, setAffiliationSearch] = React.useState("");
  const [isAffiliationOpen, setIsAffiliationOpen] = React.useState(false);
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>(
    {},
  );

  React.useEffect(() => {
    if (open) {
      if (isEdit && service) {
        setName(service.name || "");
        setLocation(service.location || "");
        setEmail(service.email || "");
        setPhoneNumber(service.phoneNumber || "");
        if (service.course) {
          setAffiliationType("course");
          setCourseId(service.course.id);
          setFacultyId("");
        } else {
          setAffiliationType("faculty");
          setFacultyId(service.faculty?.id || "");
          setCourseId("");
        }
        setSchedule(withSlotKeys(normalizeSchedule(service.schedule)));
      } else {
        setName("");
        setLocation("");
        setEmail("");
        setPhoneNumber("");
        setAffiliationType("faculty");
        setFacultyId("");
        setCourseId("");
        setSchedule([]);
      }
      setFormErrors({});
      setAffiliationSearch("");
      setIsAffiliationOpen(false);
    }
  }, [open, isEdit, service]);

  const clearError = (key: string) => {
    if (formErrors[key]) {
      setFormErrors((prev) => ({ ...prev, [key]: "" }));
    }
  };

  const handleAddSlot = () => {
    setSchedule((prev) => [
      ...prev,
      {
        _key: crypto.randomUUID(),
        dayOfWeek: "Monday",
        startTime: "09:00",
        endTime: "17:00",
      },
    ]);
    clearError("schedule");
  };

  const handleRemoveSlot = (index: number) => {
    setSchedule((prev) => prev.filter((_, idx) => idx !== index));
    clearError("schedule");
  };

  const handleSlotChange = (
    index: number,
    field: keyof ScheduleSlot,
    value: string,
  ) => {
    setSchedule((prev) =>
      prev.map((slot, idx) =>
        idx === index ? { ...slot, [field]: value } : slot,
      ),
    );
    clearError("schedule");
  };

  const validate = (): boolean => {
    const errors: Record<string, string> = {};

    if (!name.trim()) {
      errors.name = "Service name is required.";
    }

    if (!location.trim()) {
      errors.location = "Location is required.";
    }

    if (email.trim() && !EMAIL_REGEX.test(email.trim())) {
      errors.email = "Invalid email format.";
    }

    if (affiliationType === "faculty" && !facultyId) {
      errors.affiliation = "Please select a faculty.";
    } else if (affiliationType === "course" && !courseId) {
      errors.affiliation = "Please select a course.";
    }

    for (let i = 0; i < schedule.length; i++) {
      const slot = schedule[i];
      if (!slot.startTime || !slot.endTime) {
        errors.schedule = "All schedule slots must have start and end times.";
        break;
      }
      if (slot.startTime >= slot.endTime) {
        errors.schedule =
          "Each schedule slot's start time must be before its end time.";
        break;
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: ServiceFormData = {
      name: name.trim(),
      location: location.trim(),
      schedule: schedule.map((slot) => ({
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime.slice(0, 5),
        endTime: slot.endTime.slice(0, 5),
      })),
    };

    if (email.trim()) {
      payload.email = email.trim();
    }
    if (phoneNumber.trim()) {
      payload.phoneNumber = phoneNumber.trim();
    }
    if (affiliationType === "faculty" && facultyId) {
      payload.facultyId = facultyId;
    } else if (affiliationType === "course" && courseId) {
      payload.courseId = courseId;
    }

    onSubmit(payload);
  };

  const affiliationItems = affiliationType === "faculty" ? faculties : courses;
  const activeAffiliationId =
    affiliationType === "faculty" ? facultyId : courseId;
  const selectedAffiliation = affiliationItems.find(
    (item) => item.id === activeAffiliationId,
  );

  const filteredAffiliationItems = React.useMemo(() => {
    const query = affiliationSearch.toLowerCase().trim();
    const filtered = query
      ? affiliationItems.filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            item.acronym?.toLowerCase().includes(query),
        )
      : affiliationItems;

    if (!activeAffiliationId) return filtered;
    const selected = filtered.filter((item) => item.id === activeAffiliationId);
    const unselected = filtered.filter(
      (item) => item.id !== activeAffiliationId,
    );
    return [...selected, ...unselected];
  }, [affiliationItems, affiliationSearch, activeAffiliationId]);

  const handleSelectAffiliation = (id: string) => {
    if (affiliationType === "faculty") {
      setFacultyId(id);
      setCourseId("");
    } else {
      setCourseId(id);
      setFacultyId("");
    }
    clearError("affiliation");
    setIsAffiliationOpen(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Request Service Edit" : "Request New Service"}
      description={
        isEdit
          ? "Propose changes to this service. An admin will review your request."
          : "Fill in the service details below to submit a creation request."
      }
      isEdit={isEdit}
      isLoading={isLoading}
      submitLabel={isEdit ? "Submit Update Request" : "Submit Create Request"}
      onSubmit={handleSubmit}
      className="max-w-lg max-h-[90vh] overflow-y-auto"
    >
      <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-700 dark:text-sky-300">
        <Info className="size-4 shrink-0 mt-0.5" />
        <span>
          Submitting this form will create a request and send it to an admin for
          approval before changes take effect. You can check active requests in
          the requests page or in the status column.
        </span>
      </div>

      <Field data-invalid={!!formErrors.name}>
        <FieldLabel htmlFor="service-name">Name</FieldLabel>
        <Input
          id="service-name"
          placeholder="e.g. Papelaria D. Beatriz"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearError("name");
          }}
          disabled={isLoading}
        />
        {formErrors.name && <FieldError>{formErrors.name}</FieldError>}
      </Field>

      <Field data-invalid={!!formErrors.location}>
        <FieldLabel htmlFor="service-location">Location</FieldLabel>
        <Input
          id="service-location"
          placeholder="e.g. B-142"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            clearError("location");
          }}
          disabled={isLoading}
        />
        {formErrors.location && <FieldError>{formErrors.location}</FieldError>}
      </Field>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field data-invalid={!!formErrors.email}>
          <FieldLabel htmlFor="service-email">Email (optional)</FieldLabel>
          <Input
            id="service-email"
            type="email"
            placeholder="e.g. contact@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            disabled={isLoading}
          />
          {formErrors.email && <FieldError>{formErrors.email}</FieldError>}
        </Field>

        <Field>
          <FieldLabel htmlFor="service-phone">
            Phone Number (optional)
          </FieldLabel>
          <Input
            id="service-phone"
            placeholder="e.g. +351 912 345 678"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            disabled={isLoading}
          />
        </Field>
      </div>

      <Field data-invalid={!!formErrors.affiliation}>
        <FieldLabel>Affiliation (Faculty or Course)</FieldLabel>
        <div className="flex gap-2 mb-2">
          <Button
            type="button"
            variant={affiliationType === "faculty" ? "default" : "outline"}
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => {
              setAffiliationType("faculty");
              setCourseId("");
              setAffiliationSearch("");
              clearError("affiliation");
            }}
            disabled={isLoading}
          >
            Faculty
          </Button>
          <Button
            type="button"
            variant={affiliationType === "course" ? "default" : "outline"}
            size="sm"
            className="flex-1 h-8 text-xs"
            onClick={() => {
              setAffiliationType("course");
              setFacultyId("");
              setAffiliationSearch("");
              clearError("affiliation");
            }}
            disabled={isLoading}
          >
            Course
          </Button>
        </div>

        <DropdownMenu
          open={isAffiliationOpen}
          onOpenChange={(nextOpen) => {
            setIsAffiliationOpen(nextOpen);
            if (!nextOpen) {
              setAffiliationSearch("");
            }
          }}
        >
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={isAffiliationOpen}
                className="w-full justify-between font-normal h-9 px-3 text-xs border-input hover:bg-accent/50"
                disabled={isLoading || affiliationItems.length === 0}
              >
                {selectedAffiliation ? (
                  <span className="truncate text-foreground font-medium">
                    {selectedAffiliation.acronym
                      ? `${selectedAffiliation.acronym} — ${selectedAffiliation.name}`
                      : selectedAffiliation.name}
                  </span>
                ) : (
                  <span className="text-muted-foreground font-medium">
                    {affiliationItems.length === 0
                      ? affiliationType === "faculty"
                        ? "No faculties available"
                        : "No courses available"
                      : affiliationType === "faculty"
                        ? "Select a faculty..."
                        : "Select a course..."}
                  </span>
                )}
                <ChevronsUpDown className="size-3.5 shrink-0 opacity-50 ml-2" />
              </Button>
            }
          />
          <DropdownMenuContent
            className="w-(--anchor-width) min-w-72 p-2"
            align="start"
            sideOffset={4}
          >
            <div className="p-1.5">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder={
                    affiliationType === "faculty"
                      ? "Search faculties..."
                      : "Search courses..."
                  }
                  value={affiliationSearch}
                  onChange={(e) => setAffiliationSearch(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  className="h-8 pl-8 pr-2 text-xs"
                  autoFocus
                />
              </div>
            </div>
            <DropdownMenuGroup>
              <div className="max-h-52 overflow-y-auto space-y-0.5 mt-1">
                {filteredAffiliationItems.length === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    {affiliationType === "faculty"
                      ? "No faculties found"
                      : "No courses found"}
                  </div>
                ) : (
                  filteredAffiliationItems.map((item) => {
                    const isSelected = activeAffiliationId === item.id;
                    const displayTitle = item.acronym || item.name;
                    const fallbackInitial =
                      affiliationType === "faculty" ? "F" : "C";

                    return (
                      <DropdownMenuCheckboxItem
                        key={item.id}
                        checked={isSelected}
                        onCheckedChange={() => handleSelectAffiliation(item.id)}
                      >
                        <Avatar className="h-6 w-6 rounded-sm shrink-0 after:rounded-sm">
                          <AvatarFallback className="rounded-sm bg-primary/10 text-primary text-[10px] font-semibold">
                            {getInitials(displayTitle, fallbackInitial)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col flex-1 min-w-0 pr-2">
                          <span className="font-medium text-xs truncate">
                            {displayTitle}
                          </span>
                          {item.acronym &&
                            item.name &&
                            item.acronym !== item.name && (
                              <span className="text-[10px] text-muted-foreground truncate">
                                {item.name}
                              </span>
                            )}
                        </div>
                      </DropdownMenuCheckboxItem>
                    );
                  })
                )}
              </div>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        {formErrors.affiliation && (
          <FieldError>{formErrors.affiliation}</FieldError>
        )}
      </Field>

      <Field data-invalid={!!formErrors.schedule}>
        <div className="flex items-center justify-between">
          <FieldLabel>Weekly Schedule</FieldLabel>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={handleAddSlot}
            disabled={isLoading}
          >
            <Plus className="size-3" />
            Add Slot
          </Button>
        </div>

        {schedule.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            No schedule slots added. Click &quot;Add Slot&quot; to specify
            opening hours.
          </p>
        ) : (
          <div className="flex flex-col gap-2 mt-1">
            {schedule.map((slot, index) => (
              <div
                key={slot._key}
                className="flex items-center gap-2 rounded-lg border p-2 bg-muted/30"
              >
                <Select
                  value={slot.dayOfWeek}
                  onValueChange={(val) =>
                    handleSlotChange(
                      index,
                      "dayOfWeek",
                      (val ?? "Monday") as DayOfWeek,
                    )
                  }
                  disabled={isLoading}
                >
                  <SelectTrigger className="w-32 h-8 text-xs">
                    <SelectValue>{slot.dayOfWeek}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {DAYS_OF_WEEK.map((day) => (
                      <SelectItem key={day} value={day}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Input
                  type="time"
                  value={slot.startTime}
                  onChange={(e) =>
                    handleSlotChange(index, "startTime", e.target.value)
                  }
                  className="h-8 text-xs flex-1"
                  disabled={isLoading}
                  aria-label="Start time"
                />

                <span className="text-xs text-muted-foreground">–</span>

                <Input
                  type="time"
                  value={slot.endTime}
                  onChange={(e) =>
                    handleSlotChange(index, "endTime", e.target.value)
                  }
                  className="h-8 text-xs flex-1"
                  disabled={isLoading}
                  aria-label="End time"
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="h-7 w-7 text-rose-500 hover:text-rose-600 shrink-0"
                  onClick={() => handleRemoveSlot(index)}
                  disabled={isLoading}
                  aria-label="Remove schedule slot"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
        {formErrors.schedule && <FieldError>{formErrors.schedule}</FieldError>}
      </Field>
    </FormDialog>
  );
}
