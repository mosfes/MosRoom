"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { Button, Tooltip, Spinner } from "@heroui/react";
import { ChevronLeft, ChevronRight, CalendarDays, Clock, CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface Booking {
  id: string;
  title: string;
  startAt: string;
  endAt: string;
  status: "PENDING" | "APPROVED";
  bookingCode: string;
}

interface RoomWithBookings {
  id: string;
  name: string;
  description: string | null;
  location: string;
  floor: string | null;
  capacity: number;
  bookings: Booking[];
}

// Timeline runs from 8:00 to 20:00 (12 hours), divided into 30-min slots
const TIMELINE_START_HOUR = 8;
const TIMELINE_END_HOUR = 20;
const TOTAL_HOURS = TIMELINE_END_HOUR - TIMELINE_START_HOUR;
const SLOTS_PER_HOUR = 2; // 30-minute slots
const TOTAL_SLOTS = TOTAL_HOURS * SLOTS_PER_HOUR;

const HOUR_LABELS = Array.from({ length: TOTAL_HOURS + 1 }, (_, i) => {
  const h = TIMELINE_START_HOUR + i;
  return `${String(h).padStart(2, "0")}:00`;
});

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatThaiDate(date: Date): string {
  const days = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
  const months = [
    "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
  ];
  return `วัน${days[date.getDay()]}ที่ ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear() + 543}`;
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function slotToTimeStr(slotIndex: number): string {
  const totalMinutes = (TIMELINE_START_HOUR * 60) + (slotIndex * 30);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Returns the percentage position within the timeline (0-100%) */
function getTimePercent(dateStr: string): number {
  const d = new Date(dateStr);
  const hours = d.getHours() + d.getMinutes() / 60;
  const clamped = Math.max(TIMELINE_START_HOUR, Math.min(TIMELINE_END_HOUR, hours));
  return ((clamped - TIMELINE_START_HOUR) / TOTAL_HOURS) * 100;
}

interface DragState {
  roomId: string;
  startSlot: number;
  endSlot: number;
}

interface TouchDragState {
  identifier: number;
  roomId: string;
  timeline: HTMLElement;
  startX: number;
  startY: number;
  activated: boolean;
}

const LONG_PRESS_DELAY_MS = 350;
const TOUCH_MOVE_TOLERANCE_PX = 10;

interface RoomTimelineProps {
  user: { id: string; role: string } | null;
  search?: string;
}

export default function RoomTimeline({ user, search }: RoomTimelineProps) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [rooms, setRooms] = useState<RoomWithBookings[]>([]);
  const [loading, setLoading] = useState(true);

  // Drag state
  const [dragState, setDragState] = useState<DragState | null>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const isDragging = useRef(false);
  const touchDrag = useRef<TouchDragState | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ignoreMouseUntil = useRef(0);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const dateStr = useMemo(() => formatDate(selectedDate), [selectedDate]);

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      selectedDate.getFullYear() === today.getFullYear() &&
      selectedDate.getMonth() === today.getMonth() &&
      selectedDate.getDate() === today.getDate()
    );
  }, [selectedDate]);

  // Current time indicator percent
  const [nowPercent, setNowPercent] = useState<number | null>(null);
  const [nowTime, setNowTime] = useState("");

  useEffect(() => {
    if (!isToday) {
      setNowPercent(null);
      setNowTime("");
      return;
    }
    const update = () => {
      const now = new Date();
      setNowTime(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      );
      const hours = now.getHours() + now.getMinutes() / 60;
      if (hours >= TIMELINE_START_HOUR && hours <= TIMELINE_END_HOUR) {
        setNowPercent(((hours - TIMELINE_START_HOUR) / TOTAL_HOURS) * 100);
      } else {
        setNowPercent(null);
      }
    };
    update();
    const timer = setInterval(update, 60_000);
    return () => clearInterval(timer);
  }, [isToday]);

  useEffect(() => {
    const fetchSchedule = async () => {
      setLoading(true);
      try {
        const searchParam = search ? `&search=${encodeURIComponent(search)}` : "";
        const res = await fetch(`/api/rooms/schedule?date=${dateStr}${searchParam}`);
        const data = await res.json();
        if (data.success) {
          setRooms(data.data);
        } else {
          toast.error("ดึงข้อมูลตารางห้องไม่สำเร็จ");
        }
      } catch {
        toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
      } finally {
        setLoading(false);
      }
    };
    fetchSchedule();
  }, [dateStr, search]);

  const goDay = (offset: number) => {
    setSelectedDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + offset);
      return d;
    });
  };

  // --- Drag handlers ---
  const handleDragStart = useCallback((roomId: string, slotIndex: number) => {
    isDragging.current = true;
    const next = { roomId, startSlot: slotIndex, endSlot: slotIndex };
    dragStateRef.current = next;
    setDragState(next);
  }, []);

  const handleDragMove = useCallback((roomId: string, slotIndex: number) => {
    if (!isDragging.current) return;
    setDragState((prev) => {
      if (!prev || prev.roomId !== roomId) return prev;
      const next = { ...prev, endSlot: slotIndex };
      dragStateRef.current = next;
      return next;
    });
  }, []);

  const handleDragEnd = useCallback(() => {
    const selection = dragStateRef.current;
    if (!isDragging.current || !selection) {
      isDragging.current = false;
      dragStateRef.current = null;
      setDragState(null);
      return;
    }
    isDragging.current = false;

    const minSlot = Math.min(selection.startSlot, selection.endSlot);
    const maxSlot = Math.max(selection.startSlot, selection.endSlot);

    const startTimeStr = slotToTimeStr(minSlot);
    const endTimeStr = slotToTimeStr(maxSlot + 1); // +1 because end is exclusive

    const start = new Date(selectedDate);
    const startMinutes = (TIMELINE_START_HOUR * 60) + (minSlot * 30);
    start.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0);

    const end = new Date(selectedDate);
    const endMinutes = (TIMELINE_START_HOUR * 60) + ((maxSlot + 1) * 30);
    end.setHours(Math.floor(endMinutes / 60), endMinutes % 60, 0, 0);

    if (!user) {
      router.push(`/login?callbackUrl=/bookings/new?roomId=${selection.roomId}`);
    } else {
      router.push(
        `/bookings/new?roomId=${selection.roomId}&date=${dateStr}&startTime=${startTimeStr}&endTime=${endTimeStr}`
      );
    }

    dragStateRef.current = null;
    setDragState(null);
  }, [selectedDate, dateStr, user, router]);

  const cancelLongPress = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  const getSlotAtX = useCallback((timeline: HTMLElement, clientX: number) => {
    const rect = timeline.getBoundingClientRect();
    const percent = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(TOTAL_SLOTS - 1, Math.floor(percent * TOTAL_SLOTS)));
  }, []);

  const handleTouchStart = useCallback((e: React.TouchEvent, roomId: string, slotIndex: number) => {
    if (e.touches.length !== 1) return;

    const timeline = (e.currentTarget as HTMLElement).closest<HTMLElement>("[data-timeline-bar]");
    if (!timeline) return;

    cancelLongPress();
    ignoreMouseUntil.current = Date.now() + 800;
    const touch = e.touches[0];
    touchDrag.current = {
      identifier: touch.identifier,
      roomId,
      timeline,
      startX: touch.clientX,
      startY: touch.clientY,
      activated: false,
    };

    longPressTimer.current = setTimeout(() => {
      const pending = touchDrag.current;
      if (!pending) return;
      pending.activated = true;
      handleDragStart(pending.roomId, slotIndex);
      longPressTimer.current = null;
    }, LONG_PRESS_DELAY_MS);
  }, [cancelLongPress, handleDragStart]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    const pending = touchDrag.current;
    if (!pending) return;
    const touch = Array.from(e.touches).find((item) => item.identifier === pending.identifier);
    if (!touch) return;

    if (!pending.activated) {
      const moved = Math.hypot(touch.clientX - pending.startX, touch.clientY - pending.startY);
      if (moved > TOUCH_MOVE_TOLERANCE_PX) {
        cancelLongPress();
        touchDrag.current = null;
      }
      return;
    }

    e.preventDefault();
    handleDragMove(pending.roomId, getSlotAtX(pending.timeline, touch.clientX));
  }, [cancelLongPress, getSlotAtX, handleDragMove]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    const pending = touchDrag.current;
    if (!pending) return;
    const ended = Array.from(e.changedTouches).some((item) => item.identifier === pending.identifier);
    if (!ended) return;

    cancelLongPress();
    touchDrag.current = null;
    if (pending.activated) {
      e.preventDefault();
      handleDragEnd();
    }
  }, [cancelLongPress, handleDragEnd]);

  const handleTouchCancel = useCallback(() => {
    cancelLongPress();
    touchDrag.current = null;
    isDragging.current = false;
    dragStateRef.current = null;
    setDragState(null);
  }, [cancelLongPress]);

  // Cancel drag on mouse leave from the whole timeline
  const handleMouseLeaveTimeline = useCallback(() => {
    if (isDragging.current) {
      // keep the selection visible but stop extending
    }
  }, []);

  // Global mouseup listener to handle drag ending outside the component
  useEffect(() => {
    const onMouseUp = () => {
      if (isDragging.current) {
        handleDragEnd();
      }
    };
    window.addEventListener("mouseup", onMouseUp);
    return () => window.removeEventListener("mouseup", onMouseUp);
  }, [handleDragEnd]);

  useEffect(() => () => cancelLongPress(), [cancelLongPress]);

  // React registers touchmove as passive. A native non-passive listener is needed
  // to stop horizontal scrolling only after the long press has activated dragging.
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    container.addEventListener("touchmove", handleTouchMove, { passive: false });
    container.addEventListener("touchend", handleTouchEnd, { passive: false });
    container.addEventListener("touchcancel", handleTouchCancel, { passive: false });
    return () => {
      container.removeEventListener("touchmove", handleTouchMove);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [handleTouchMove, handleTouchEnd, handleTouchCancel]);

  // Compute drag selection highlight
  const dragHighlight = useMemo(() => {
    if (!dragState) return null;
    const minSlot = Math.min(dragState.startSlot, dragState.endSlot);
    const maxSlot = Math.max(dragState.startSlot, dragState.endSlot);
    const leftPercent = (minSlot / TOTAL_SLOTS) * 100;
    const widthPercent = ((maxSlot - minSlot + 1) / TOTAL_SLOTS) * 100;
    return {
      roomId: dragState.roomId,
      left: leftPercent,
      width: widthPercent,
      startTime: slotToTimeStr(minSlot),
      endTime: slotToTimeStr(maxSlot + 1),
    };
  }, [dragState]);

  return (
    <div>
      {/* Date Navigation */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <Button
            isIconOnly
            variant="flat"
            size="sm"
            radius="full"
            onPress={() => goDay(-1)}
            aria-label="วันก่อนหน้า"
          >
            <ChevronLeft size={18} />
          </Button>

          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-outline rounded-xl min-w-[260px] justify-center">
            <CalendarDays size={18} className="text-primary-sky" />
            <span className="font-semibold text-ink">{formatThaiDate(selectedDate)}</span>
          </div>

          <Button
            isIconOnly
            variant="flat"
            size="sm"
            radius="full"
            onPress={() => goDay(1)}
            aria-label="วันถัดไป"
          >
            <ChevronRight size={18} />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {!isToday && (
            <Button
              size="sm"
              variant="flat"
              color="primary"
              onPress={() => setSelectedDate(new Date())}
              startContent={<Clock size={14} />}
            >
              วันนี้
            </Button>
          )}
          <input
            type="date"
            value={dateStr}
            onChange={(e) => {
              if (e.target.value) setSelectedDate(new Date(e.target.value + "T00:00:00"));
            }}
            className="border border-outline rounded-xl px-3 py-1.5 text-sm bg-white text-ink cursor-pointer"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 mb-4 text-sm text-muted">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 h-4 rounded bg-sky-400/80" />
          <span>อนุมัติแล้ว</span>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-block w-4 h-4 rounded-md bg-primary-sky/10 border-2 border-dashed border-primary-sky/40" />
          <span>กดค้างแล้วลากเพื่อจอง</span>
        </div>
        {isToday && (
          <div className="flex items-center gap-1.5">
            {nowPercent !== null ? (
              <>
                <span className="inline-block w-4 h-0.5 bg-danger-coral" />
                <span>เวลาปัจจุบัน {nowTime}</span>
              </>
            ) : (
              <>
                <Clock size={14} />
                <span>ขณะนี้ {nowTime} น. (นอกช่วงตาราง 08:00–20:00)</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Timeline Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <Spinner size="lg" />
        </div>
      ) : rooms.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-large border border-outline">
          <CalendarDays size={48} className="mx-auto text-default-300 mb-4" />
          <h2 className="text-xl font-semibold mb-2">ไม่พบห้องประชุม</h2>
          <p className="text-muted">ติดต่อผู้ดูแลระบบเพื่อเพิ่มห้องประชุม</p>
        </div>
      ) : (
        <div
          className="bg-white border border-outline rounded-xl overflow-hidden shadow-sm select-none"
          onMouseLeave={handleMouseLeaveTimeline}
        >
          {/* Scrollable container */}
          <div ref={scrollContainerRef} className="overflow-x-auto">
            <div className="min-w-[900px]">
              {/* Time header */}
              <div className="flex border-b border-outline sticky top-0 bg-surface z-10">
                <div className="w-[160px] min-w-[160px] px-4 py-3 text-sm font-semibold text-muted border-r border-outline">
                  ห้องประชุม
                </div>
                <div className="flex-1 relative">
                  <div className="flex">
                    {HOUR_LABELS.map((label, i) => (
                      <div
                        key={label}
                        className="text-xs text-muted py-3 text-center"
                        style={{
                          width: i < TOTAL_HOURS ? `${100 / TOTAL_HOURS}%` : 0,
                          marginLeft: i === 0 ? "-12px" : undefined,
                        }}
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Room rows */}
              {rooms.map((room, roomIdx) => (
                <div
                  key={room.id}
                  className={`flex border-b border-outline last:border-b-0 transition-colors ${
                    roomIdx % 2 === 0 ? "bg-white" : "bg-surface/50"
                  }`}
                >
                  {/* Room label */}
                  <div className="w-[160px] min-w-[160px] px-4 py-3 border-r border-outline">
                    <p className="font-semibold text-sm text-ink truncate">{room.name}</p>
                    <p className="text-xs text-muted truncate">
                      {room.location} {room.floor ? `ชั้น ${room.floor}` : ""}
                    </p>
                    <p className="text-xs text-muted">{room.capacity} คน</p>
                  </div>

                  {/* Timeline bar */}
                  <div
                    data-timeline-bar
                    className="flex-1 relative min-h-[64px] touch-pan-x"
                    style={{ WebkitTouchCallout: "none" }}
                    onContextMenu={(e) => {
                      if (touchDrag.current) e.preventDefault();
                    }}
                  >
                    {/* 30-minute slot grid (invisible click/drag targets) */}
                    {Array.from({ length: TOTAL_SLOTS }).map((_, slotIdx) => {
                      const isHourBoundary = slotIdx % SLOTS_PER_HOUR === 0;
                      const isInDragSelection =
                        dragHighlight &&
                        dragHighlight.roomId === room.id &&
                        slotIdx >= Math.min(dragState!.startSlot, dragState!.endSlot) &&
                        slotIdx <= Math.max(dragState!.startSlot, dragState!.endSlot);

                      return (
                        <div
                          key={slotIdx}
                          className={`absolute top-0 bottom-0 cursor-crosshair transition-colors ${
                            isHourBoundary ? "border-l border-outline/50" : "border-l border-outline/20"
                          } ${isInDragSelection ? "" : "hover:bg-primary-sky/5"}`}
                          style={{
                            left: `${(slotIdx / TOTAL_SLOTS) * 100}%`,
                            width: `${100 / TOTAL_SLOTS}%`,
                          }}
                          onMouseDown={(e) => {
                            if (Date.now() < ignoreMouseUntil.current) return;
                            e.preventDefault();
                            handleDragStart(room.id, slotIdx);
                          }}
                          onMouseEnter={() => handleDragMove(room.id, slotIdx)}
                          onTouchStart={(e) => handleTouchStart(e, room.id, slotIdx)}
                          title={`${slotToTimeStr(slotIdx)} - ${slotToTimeStr(slotIdx + 1)}`}
                        />
                      );
                    })}

                    {/* Drag selection highlight */}
                    {dragHighlight && dragHighlight.roomId === room.id && (
                      <div
                        className="absolute top-1 bottom-1 rounded-lg bg-primary-sky/15 border-2 border-dashed border-primary-sky/50 z-[6] pointer-events-none flex items-center justify-center"
                        style={{
                          left: `${dragHighlight.left}%`,
                          width: `${dragHighlight.width}%`,
                        }}
                      >
                        <span className="text-xs font-semibold text-primary-sky whitespace-nowrap bg-white/80 px-2 py-0.5 rounded-full">
                          {dragHighlight.startTime} - {dragHighlight.endTime}
                        </span>
                      </div>
                    )}

                    {/* Booking blocks */}
                    {room.bookings.map((booking) => {
                      const leftPercent = getTimePercent(booking.startAt);
                      const rightPercent = getTimePercent(booking.endAt);
                      const widthPercent = rightPercent - leftPercent;

                      if (widthPercent <= 0) return null;

                      return (
                        <Tooltip
                          key={booking.id}
                          content={
                            <div className="px-2 py-1.5">
                              <p className="font-semibold">{booking.title}</p>
                              <p className="text-xs opacity-80">
                                {formatTime(booking.startAt)} - {formatTime(booking.endAt)}
                              </p>
                              <p className="text-xs opacity-60">{booking.bookingCode}</p>
                              <div className="flex items-center gap-1.5 mt-1">
                                <CheckCircle2 className="w-3 h-3 text-success" />
                                <span className="text-xs">อนุมัติแล้ว</span>
                              </div>
                            </div>
                          }
                          placement="top"
                          delay={200}
                        >
                          <div
                            data-booking-block
                            className="absolute top-2 bottom-2 rounded-lg flex items-center px-2 overflow-hidden cursor-default z-[5] border transition-shadow hover:shadow-md bg-sky-400/20 border-sky-400/40 text-sky-700"
                            style={{
                              left: `${leftPercent}%`,
                              width: `${widthPercent}%`,
                            }}
                          >
                            <span className="text-xs font-medium truncate">
                              {booking.title}
                            </span>
                          </div>
                        </Tooltip>
                      );
                    })}

                    {/* Current time indicator */}
                    {nowPercent !== null && (
                      <div
                        className="absolute top-0 bottom-0 w-[2px] bg-danger-coral z-10 pointer-events-none"
                        style={{ left: `${nowPercent}%` }}
                      >
                        <div className="absolute -top-1 -left-[4px] w-[10px] h-[10px] bg-danger-coral rounded-full" />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
