"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Chip, Input, Link, Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure, Tooltip, Textarea, Select, SelectItem, CheckboxGroup, Checkbox } from "@heroui/react";
import { Search, Edit, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

const roomSchema = z.object({
  name: z.string().min(1, "กรุณาระบุชื่อห้อง"),
  description: z.string().optional(),
  location: z.string().min(1, "กรุณาระบุสถานที่"),
  floor: z.string().optional(),
  capacity: z.string().transform(val => parseInt(val, 10)).refine(val => val > 0, "ความจุต้องมากกว่า 0"),
  equipment: z.array(z.string()).min(1, "กรุณาเลือกอุปกรณ์อย่างน้อย 1 อย่าง"),
  status: z.enum(["ACTIVE", "MAINTENANCE", "INACTIVE"]),
});

type RoomForm = z.infer<typeof roomSchema>;

const equipmentList = [
  "โปรเจกเตอร์",
  "จอทีวี",
  "ไมโครโฟน",
  "ลำโพง",
  "กล้องประชุม",
  "กระดานไวท์บอร์ด",
  "Video Conference",
  "Wi-Fi"
];

export default function AdminRoomsPage() {
  const [rooms, setRooms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  
  const {isOpen: isDeleteOpen, onOpen: onDeleteOpen, onOpenChange: onDeleteOpenChange} = useDisclosure();
  const [roomToDelete, setRoomToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {isOpen: isFormOpen, onOpen: onFormOpen, onOpenChange: onFormOpenChange, onClose: onFormClose} = useDisclosure();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<RoomForm>({
    resolver: zodResolver(roomSchema),
    defaultValues: {
      status: "ACTIVE",
      equipment: [],
    }
  });

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rooms?search=${encodeURIComponent(search)}&limit=100`);
      const data = await res.json();
      if (data.success) {
        setRooms(data.data);
      } else {
        toast.error("ดึงข้อมูลห้องประชุมไม่สำเร็จ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [search]);

  const handleDeleteClick = (room: any) => {
    setRoomToDelete(room);
    onDeleteOpen();
  };

  const confirmDelete = async (onClose: () => void) => {
    if (!roomToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/rooms/${roomToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        toast.success("ลบห้องสำเร็จ");
        fetchRooms();
        onClose();
      } else {
        toast.error(data.message || "ลบห้องไม่สำเร็จ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddOpen = () => {
    setIsEditMode(false);
    setSelectedRoomId(null);
    reset({
      name: "",
      description: "",
      location: "",
      floor: "",
      capacity: undefined as any,
      equipment: [],
      status: "ACTIVE",
    });
    onFormOpen();
  };

  const handleEditOpen = (room: any) => {
    setIsEditMode(true);
    setSelectedRoomId(room.id);
    reset({
      name: room.name,
      description: room.description || "",
      location: room.location,
      floor: room.floor || "",
      capacity: room.capacity.toString(),
      equipment: room.equipment || [],
      status: room.status,
    });
    onFormOpen();
  };

  const onFormSubmit = async (data: RoomForm) => {
    setIsSubmitting(true);
    try {
      const url = isEditMode ? `/api/rooms/${selectedRoomId}` : "/api/rooms";
      const method = isEditMode ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      
      if (result.success) {
        toast.success(isEditMode ? "แก้ไขห้องประชุมสำเร็จ" : "เพิ่มห้องประชุมสำเร็จ");
        fetchRooms();
        onFormClose();
      } else {
        toast.error(result.message || (isEditMode ? "เกิดข้อผิดพลาดในการแก้ไข" : "เกิดข้อผิดพลาดในการเพิ่มห้อง"));
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">จัดการห้องประชุม</h1>
          <p className="text-muted mt-1">เพิ่ม แก้ไข ลบ หรือเปลี่ยนสถานะห้องประชุม</p>
        </div>
        <Button onPress={handleAddOpen} color="primary" radius="medium" startContent={<Plus size={20} />}>
          เพิ่มห้องประชุม
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 mb-6 bg-white p-4 rounded-large border border-outline shadow-sm">
        <Input
          placeholder="ค้นหาชื่อห้อง หรือ สถานที่..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          startContent={<Search className="text-default-400" size={20} />}
          className="max-w-md"
          variant="bordered"
          radius="small"
        />
      </div>

      <div className="bg-white rounded-large border border-outline shadow-sm overflow-x-auto">
        <Table aria-label="รายการห้องประชุม" removeWrapper>
          <TableHeader>
            <TableColumn>ชื่อห้อง / สถานที่</TableColumn>
            <TableColumn>ความจุ</TableColumn>
            <TableColumn>สถานะ</TableColumn>
            <TableColumn align="center">จัดการ</TableColumn>
          </TableHeader>
          <TableBody 
            emptyContent={loading ? "กำลังโหลดข้อมูล..." : "ไม่พบห้องประชุม"}
            items={rooms}
            isLoading={loading}
          >
            {(item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="flex flex-col">
                    <p className="font-bold text-ink">{item.name}</p>
                    <p className="text-sm text-muted">{item.location} {item.floor ? `ชั้น ${item.floor}` : ""}</p>
                  </div>
                </TableCell>
                <TableCell>
                  {item.capacity} คน
                </TableCell>
                <TableCell>
                  <Chip color={
                    item.status === "ACTIVE" ? "success" : 
                    item.status === "MAINTENANCE" ? "warning" : "default"
                  } variant="flat" size="sm">
                    {item.status === "ACTIVE" ? "เปิดใช้งาน" : 
                     item.status === "MAINTENANCE" ? "ซ่อมบำรุง" : "ปิดใช้งาน"}
                  </Chip>
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-center gap-2">
                    <Tooltip content="แก้ไขห้อง">
                      <Button 
                        isIconOnly 
                        size="sm" 
                        variant="light" 
                        onPress={() => handleEditOpen(item)}
                      >
                        <Edit size={18} className="text-muted" />
                      </Button>
                    </Tooltip>
                    <Tooltip content="ลบห้อง" color="danger">
                      <Button 
                        isIconOnly 
                        size="sm" 
                        variant="light" 
                        color="danger"
                        onPress={() => handleDeleteClick(item)}
                      >
                        <Trash2 size={18} />
                      </Button>
                    </Tooltip>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Delete Modal */}
      <Modal isOpen={isDeleteOpen} onOpenChange={onDeleteOpenChange}>
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">ยืนยันการลบห้อง</ModalHeader>
              <ModalBody>
                <p>คุณต้องการลบห้อง <strong>{roomToDelete?.name}</strong> ใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
              </ModalBody>
              <ModalFooter>
                <Button color="default" variant="light" onPress={onClose}>
                  ยกเลิก
                </Button>
                <Button color="danger" onPress={() => confirmDelete(onClose)} isLoading={isDeleting}>
                  ลบห้อง
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* Form Modal */}
      <Modal isOpen={isFormOpen} onOpenChange={onFormOpenChange} size="3xl" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">{isEditMode ? "แก้ไขห้องประชุม" : "เพิ่มห้องประชุม"}</ModalHeader>
              <ModalBody>
                <form id="room-form" onSubmit={handleSubmit(onFormSubmit)} className="flex flex-col gap-4">
                  <Input
                    {...register("name")}
                    label="ชื่อห้อง"
                    placeholder="เช่น Cloud Meeting 1"
                    variant="bordered"
                    isInvalid={!!errors.name}
                    errorMessage={errors.name?.message}
                    radius="small"
                  />

                  <Textarea
                    {...register("description")}
                    label="คำอธิบาย"
                    placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ)"
                    variant="bordered"
                    radius="small"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      {...register("location")}
                      label="อาคาร/สถานที่"
                      placeholder="เช่น อาคาร A"
                      variant="bordered"
                      isInvalid={!!errors.location}
                      errorMessage={errors.location?.message}
                      radius="small"
                    />
                    
                    <Input
                      {...register("floor")}
                      label="ชั้น (ไม่บังคับ)"
                      placeholder="เช่น 12"
                      variant="bordered"
                      radius="small"
                    />
                  </div>

                  <Input
                    {...register("capacity")}
                    type="number"
                    label="ความจุ (คน)"
                    placeholder="จำนวนคนสูงสุด"
                    variant="bordered"
                    isInvalid={!!errors.capacity}
                    errorMessage={errors.capacity?.message}
                    radius="small"
                  />
                  
                  <Controller
                    name="status"
                    control={control}
                    render={({ field }) => (
                      <Select
                        label="สถานะ"
                        variant="bordered"
                        radius="small"
                        selectedKeys={field.value ? [field.value] : []}
                        onChange={field.onChange}
                        isInvalid={!!errors.status}
                        errorMessage={errors.status?.message}
                      >
                        <SelectItem key="ACTIVE" value="ACTIVE">เปิดใช้งาน</SelectItem>
                        <SelectItem key="MAINTENANCE" value="MAINTENANCE">ซ่อมบำรุง</SelectItem>
                        <SelectItem key="INACTIVE" value="INACTIVE">ปิดใช้งาน</SelectItem>
                      </Select>
                    )}
                  />

                  <Controller
                    name="equipment"
                    control={control}
                    render={({ field }) => (
                      <CheckboxGroup
                        label="อุปกรณ์ที่มีในห้อง"
                        value={field.value}
                        onChange={field.onChange}
                        isInvalid={!!errors.equipment}
                        errorMessage={errors.equipment?.message}
                        orientation="horizontal"
                        className="gap-4 flex-wrap mt-2"
                      >
                        {equipmentList.map((eq) => (
                          <Checkbox key={eq} value={eq} radius="sm">{eq}</Checkbox>
                        ))}
                      </CheckboxGroup>
                    )}
                  />
                </form>
              </ModalBody>
              <ModalFooter>
                <Button color="default" variant="light" onPress={onClose}>
                  ยกเลิก
                </Button>
                <Button type="submit" form="room-form" color="primary" isLoading={isSubmitting}>
                  {isEditMode ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
