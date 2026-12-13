import { useEffect, useMemo, useState } from "react";
import { addHours, format } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import { toast } from "sonner";
import { getDeviceTimeZone, getTimeZoneLabel } from "@/lib/timezone";

function dayOfWeekFromDate(value: string) {
  return new Date(value + "T12:00:00Z").getUTCDay();
}

function normalizeTime(value: string) {
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function is24HourTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

interface Slot {
  id?: string;
  available_date: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export default function SpecialistAvailability() {
  const { user } = useAuth();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [timeZone, setTimeZone] = useState(getDeviceTimeZone());
  const [selectedDates, setSelectedDates] = useState<Date[]>([]);
  const [selectedTimes, setSelectedTimes] = useState<string[]>([]);
  const [timeToAdd, setTimeToAdd] = useState("18:00");

  const load = async () => {
    if (!user) return;

    const { data: profile } = await supabase
      .from("specialist_profiles")
      .select("timezone")
      .eq("id", user.id)
      .maybeSingle();

    if (profile?.timezone) setTimeZone(profile.timezone);

    const { data, error } = await supabase
      .from("specialist_availability")
      .select("id, available_date, day_of_week, start_time, end_time, is_active")
      .eq("specialist_id", user.id)
      .order("day_of_week", { ascending: true });

    if (error) {
      toast.error(error.message);
      return;
    }

    setSlots((data ?? []).filter((slot) => Boolean(slot.available_date)));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const dateOptions = useMemo(() => {
    const today = new Date();
    return {
      min: format(today, "yyyy-MM-dd"),
      max: format(new Date(today.getFullYear() + 1, 11, 31), "yyyy-MM-dd"),
    };
  }, []);

  const addTime = () => {
    if (!is24HourTime(timeToAdd) || Number(timeToAdd.slice(0, 2)) > 22) {
      toast.error("Choose a start time between 00:00 and 22:59 so a one-hour slot can fit.");
      return;
    }
    if (selectedTimes.includes(timeToAdd)) {
      toast.error("That time has already been added.");
      return;
    }
    setSelectedTimes((current) => [...current, timeToAdd].sort());
  };

  const update = (index: number, patch: Partial<Slot>) =>
    setSlots((current) =>
      current.map((slot, slotIndex) =>
        slotIndex === index ? { ...slot, ...patch } : slot
      )
    );

  const updateDate = (index: number, value: string) => {
    if (!value) return;
    update(index, { available_date: value, day_of_week: dayOfWeekFromDate(value) });
  };

  const updateTime = (index: number, field: "start_time" | "end_time", value: string) => {
    const normalized = normalizeTime(value.replace(/\s/g, ""));
    if (normalized.length <= 5) update(index, { [field]: normalized });
  };

  const remove = async (index: number) => {
    const slot = slots[index];

    if (slot?.id) {
      const { error } = await supabase
        .from("specialist_availability")
        .delete()
        .eq("id", slot.id);

      if (error) {
        toast.error(error.message);
        return;
      }
    }

    setSlots((current) => current.filter((_, slotIndex) => slotIndex !== index));
  };

  const save = async () => {
    if (!user) return;

    const invalid = slots.find((slot) => !is24HourTime(normalizeTime(slot.start_time)) || !is24HourTime(normalizeTime(slot.end_time)));
    if (invalid) {
      toast.error("Use 24-hour time in HH:MM format, for example 09:00 or 23:59.");
      return;
    }

    if (selectedDates.length > 0 && selectedTimes.length === 0) {
      toast.error("Add at least one time slot for the selected dates.");
      return;
    }

    const existingSlots = slots.filter((slot) => Boolean(slot.id));
    const newSlots = slots.filter((slot) => !slot.id);
    const selectedDateKeys = selectedDates.map((date) => format(date, "yyyy-MM-dd"));
    const bulkSlots = selectedDateKeys.flatMap((available_date) =>
      selectedTimes.map((start_time) => ({
        available_date,
        day_of_week: dayOfWeekFromDate(available_date),
        start_time,
        end_time: format(addHours(new Date(`2000-01-01T${start_time}:00`), 1), "HH:mm"),
        is_active: true,
      }))
    );
    const existingKeys = new Set(
      [...slots, ...bulkSlots].map((slot) => `${slot.available_date}|${slot.start_time}`)
    );
    const dedupedBulkSlots = bulkSlots.filter((slot, index) => {
      const key = `${slot.available_date}|${slot.start_time}`;
      const firstIndex = bulkSlots.findIndex((candidate) =>
        `${candidate.available_date}|${candidate.start_time}` === key
      );
      return firstIndex === index && !slots.some((existing) =>
        existing.available_date === slot.available_date && existing.start_time === slot.start_time
      );
    });

    const updates = existingSlots.map(({ id, available_date, day_of_week, start_time, end_time, is_active }) => ({
      id,
      specialist_id: user.id,
      available_date,
      day_of_week,
      start_time,
      end_time,
      is_active,
    }));

    const inserts = [...newSlots, ...dedupedBulkSlots].map(({ available_date, day_of_week, start_time, end_time, is_active }) => ({
      specialist_id: user.id,
      available_date,
      day_of_week,
      start_time,
      end_time,
      is_active,
    }));

    const { error: updateError } = updates.length
      ? await supabase.from("specialist_availability").upsert(updates)
      : { error: null };

    if (updateError) {
      toast.error(updateError.message);
      return;
    }

    const { error: insertError } = inserts.length
      ? await supabase.from("specialist_availability").insert(inserts)
      : { error: null };

    if (insertError) {
      toast.error(insertError.message);
      return;
    }

    if (dedupedBulkSlots.length > 0) {
      toast.success(`Added ${selectedTimes.length} time slots across ${selectedDateKeys.length} selected dates (${dedupedBulkSlots.length} new entries).`, { duration: 6000 });
    } else {
      toast.success("Availability saved", { duration: 5000 });
    }
    setSelectedDates([]);
    setSelectedTimes([]);
    await load();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Availability</h1>
        <p className="mt-1 text-muted-foreground">
          Weekly recurring slots in your specialist timezone ({getTimeZoneLabel(timeZone)}).
        </p>
        <div className="mt-3 rounded-2xl border bg-accent/40 p-4 text-sm leading-6 text-muted-foreground">
          <span className="font-semibold text-foreground">Timezone notice:</span>{" "}
          Your device timezone ({getTimeZoneLabel(getDeviceTimeZone())}) is shown here.
          Availability times are saved in your selected specialist timezone, and clients
          see the converted time in their own device timezone.
        </div>
      </header>

      <div className="rounded-2xl border bg-muted/30 p-4 text-sm text-muted-foreground">
        Add one or more recurring time ranges for each day. Customers will only see slots
        that fall inside an active range for the selected day.
      </div>

      <Card className="space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-semibold">Select multiple dates</h2>
          <p className="mt-1 text-sm text-muted-foreground">Click dates to select or deselect them. You can choose several dates across different weeks.</p>
        </div>
        <div className="flex justify-center rounded-xl border bg-background p-2">
          <Calendar
            mode="multiple"
            selected={selectedDates}
            onSelect={(dates) => setSelectedDates(dates ?? [])}
            disabled={[
              { before: new Date(dateOptions.min + "T00:00:00") },
              { after: new Date(dateOptions.max + "T23:59:59") },
            ]}
            numberOfMonths={1}
            className="w-full"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">{selectedDates.length} dates selected</span>
          {selectedDates.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedDates([])}>Clear dates</Button>}
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="min-w-0">
            <span className="mb-1 block text-xs text-muted-foreground">Add a start time (each slot is 1 hour)</span>
            <Input
              type="time"
              max="22:59"
              value={timeToAdd}
              onChange={(event) => setTimeToAdd(event.target.value)}
              aria-label="New one-hour availability start time"
            />
          </label>
          <Button type="button" variant="outline" onClick={addTime}>+ Add time slot</Button>
        </div>
        {selectedTimes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedTimes.map((time) => (
              <button
                key={time}
                type="button"
                onClick={() => setSelectedTimes((current) => current.filter((value) => value !== time))}
                className="rounded-full border bg-muted/40 px-3 py-1.5 text-sm font-medium hover:bg-muted"
                aria-label={`Remove ${time} time slot`}
              >
                {time}–{format(addHours(new Date(`2000-01-01T${time}:00`), 1), "HH:mm")} ×
              </button>
            ))}
          </div>
        )}
        <p className="text-xs text-muted-foreground">The selected time slots will be added to every selected date when you save.</p>
      </Card>

      <div className="space-y-3">
        {slots.map((slot, index) => (
          <Card
            key={slot.id ?? `new-${slot.day_of_week}-${index}`}
            className="grid gap-3 p-4 sm:grid-cols-[80px_minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-center"
          >
            <label className="min-w-0">
              <span className="mb-1 block text-xs text-muted-foreground">Date</span>
              <Input
                type="date"
                min={dateOptions.min}
                max={dateOptions.max}
                value={slot.available_date}
                onChange={(event) => updateDate(index, event.target.value)}
                className="w-full min-w-0"
                aria-label="Availability date"
              />
              <span className="mt-1 block text-xs text-muted-foreground">
                {slot.available_date ? format(new Date(slot.available_date + "T12:00:00"), "EEE, MMM d, yyyy") : "Select a date"}
              </span>
            </label>

            <label className="min-w-0">
              <span className="mb-1 block text-xs text-muted-foreground">Start time · 24-hour (00:00–23:59)</span>
              <Input
                type="text"
                inputMode="numeric"
                pattern="(?:[01]\d|2[0-3]):[0-5]\d"
                maxLength={5}
                placeholder="09:00"
                value={normalizeTime(slot.start_time)}
                onChange={(event) => updateTime(index, "start_time", event.target.value)}
                className="w-full min-w-0"
                aria-label="Start time in 24-hour format"
              />
            </label>

            <label className="min-w-0">
              <span className="mb-1 block text-xs text-muted-foreground">End time · 24-hour (00:00–23:59)</span>
              <Input
                type="text"
                inputMode="numeric"
                pattern="(?:[01]\d|2[0-3]):[0-5]\d"
                maxLength={5}
                placeholder="17:00"
                value={normalizeTime(slot.end_time)}
                onChange={(event) => updateTime(index, "end_time", event.target.value)}
                className="w-full min-w-0"
                aria-label="End time in 24-hour format"
              />
            </label>

            <div className="flex items-center gap-2">
              <Switch
                checked={slot.is_active}
                onCheckedChange={(value) => update(index, { is_active: value })}
              />
              <span className="text-sm text-muted-foreground">Active</span>
            </div>

            <Button variant="ghost" size="sm" onClick={() => remove(index)}>
              Remove
            </Button>
          </Card>
        ))}
      </div>

      {(slots.length > 0 || (selectedDates.length > 0 && selectedTimes.length > 0)) && (
        <Button onClick={save} className="bg-gradient-brand text-primary-foreground">
          Save Availability
        </Button>
      )}
    </div>
  );
}
