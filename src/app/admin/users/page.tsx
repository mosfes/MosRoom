"use client";

import { useEffect, useState } from "react";
import { Chip, Table, TableBody, TableCell, TableColumn, TableHeader, TableRow, Button, Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, useDisclosure, Input, Select, SelectItem, Tooltip } from "@heroui/react";
import { Plus, Eye, EyeOff, Edit, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const createUserSchema = z.object({
  name: z.string().min(1, "กรุณากรอกชื่อ-นามสกุล"),
  username: z.string().min(1, "กรุณากรอกชื่อผู้ใช้"),
  email: z.string().email("รูปแบบอีเมลไม่ถูกต้อง"),
  password: z.string().optional(),
  role: z.enum(["ADMIN", "BOOKER"]),
});

type CreateUserForm = z.infer<typeof createUserSchema>;

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const {isOpen: isFormOpen, onOpen: onFormOpen, onOpenChange: onFormOpenChange, onClose: onFormClose} = useDisclosure();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const {isOpen: isDeleteOpen, onOpen: onDeleteOpen, onOpenChange: onDeleteOpenChange, onClose: onDeleteClose} = useDisclosure();
  const [userToDelete, setUserToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      role: "BOOKER",
    },
  });

  const fetchUsers = () => {
    setLoading(true);
    fetch("/api/admin/users?limit=100")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setUsers(data.data);
        } else {
          toast.error("ดึงข้อมูลผู้ใช้งานไม่สำเร็จ");
        }
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleAddOpen = () => {
    setIsEditMode(false);
    setSelectedUserId(null);
    reset({
      name: "",
      username: "",
      email: "",
      password: "",
      role: "BOOKER",
    });
    setIsVisible(false);
    onFormOpen();
  };

  const handleEditOpen = (user: any) => {
    setIsEditMode(true);
    setSelectedUserId(user.id);
    reset({
      name: user.name,
      username: user.username,
      email: user.email,
      password: "", // Leave blank for edit unless they want to change
      role: user.role,
    });
    setIsVisible(false);
    onFormOpen();
  };

  const onFormSubmit = async (data: CreateUserForm) => {
    if (!isEditMode && (!data.password || data.password.trim() === "")) {
      setError("password", { type: "manual", message: "กรุณากำหนดรหัสผ่าน" });
      return;
    }

    setIsSubmitting(true);
    try {
      const url = isEditMode ? `/api/admin/users/${selectedUserId}` : "/api/admin/users";
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      
      if (result.success) {
        toast.success(isEditMode ? "อัปเดตผู้ใช้งานสำเร็จ" : "สร้างผู้ใช้งานสำเร็จ");
        fetchUsers();
        onFormClose();
      } else {
        toast.error(result.message || (isEditMode ? "อัปเดตผู้ใช้งานไม่สำเร็จ" : "สร้างผู้ใช้งานไม่สำเร็จ"));
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/admin/users/${userToDelete.id}`, {
        method: "DELETE",
      });
      const result = await res.json();
      if (result.success) {
        toast.success("ลบผู้ใช้งานสำเร็จ");
        fetchUsers();
        onDeleteClose();
      } else {
        toast.error(result.message || "ลบผู้ใช้งานไม่สำเร็จ");
      }
    } catch (error) {
      toast.error("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold">จัดการผู้ใช้งาน</h1>
          <p className="text-muted mt-1">รายชื่อผู้ใช้งานระบบทั้งหมด</p>
        </div>
        <Button 
          color="primary" 
          startContent={<Plus size={20} />} 
          onPress={handleAddOpen}
        >
          เพิ่มผู้ใช้งาน
        </Button>
      </div>

      <div className="bg-white rounded-large border border-outline shadow-sm overflow-x-auto">
        <Table aria-label="รายชื่อผู้ใช้งาน" removeWrapper>
          <TableHeader>
            <TableColumn>ชื่อ-นามสกุล / อีเมล</TableColumn>
            <TableColumn>บทบาท</TableColumn>
            <TableColumn>สถานะ</TableColumn>
            <TableColumn>วันที่สมัคร</TableColumn>
            <TableColumn align="center">จัดการ</TableColumn>
          </TableHeader>
          <TableBody 
            emptyContent={loading ? "กำลังโหลดข้อมูล..." : "ไม่พบผู้ใช้งาน"}
            items={users}
            isLoading={loading}
          >
            {(item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <div className="flex flex-col">
                    <p className="font-bold text-ink">{item.name}</p>
                    <p className="text-sm text-muted">{item.email}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <Chip color={item.role === "ADMIN" ? "secondary" : "default"} variant="flat" size="sm">
                    {item.role === "ADMIN" ? "ผู้ดูแลระบบ" : "ผู้ใช้งานทั่วไป"}
                  </Chip>
                </TableCell>
                <TableCell>
                  <Chip color={item.isActive ? "success" : "danger"} variant="flat" size="sm">
                    {item.isActive ? "ใช้งานได้" : "ถูกระงับ"}
                  </Chip>
                </TableCell>
                <TableCell className="text-sm text-muted">
                  {format(new Date(item.createdAt), "d MMM yyyy", { locale: th })}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-center">
                    <Tooltip content="แก้ไขข้อมูล">
                      <Button 
                        isIconOnly 
                        size="sm" 
                        variant="light" 
                        onPress={() => handleEditOpen(item)}
                      >
                        <Edit size={18} className="text-muted" />
                      </Button>
                    </Tooltip>
                    <Tooltip content="ลบผู้ใช้งาน" color="danger">
                      <Button 
                        isIconOnly 
                        size="sm" 
                        variant="light" 
                        color="danger"
                        onPress={() => {
                          setUserToDelete(item);
                          onDeleteOpen();
                        }}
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

      {/* Form Modal */}
      <Modal isOpen={isFormOpen} onOpenChange={onFormOpenChange} size="2xl" scrollBehavior="inside">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">{isEditMode ? "แก้ไขข้อมูลผู้ใช้งาน" : "เพิ่มผู้ใช้งานใหม่"}</ModalHeader>
              <ModalBody>
                <form id="user-form" onSubmit={handleSubmit(onFormSubmit)} className="flex flex-col gap-4">
                  <Input
                    {...register("name")}
                    label="ชื่อ-นามสกุล"
                    placeholder="เช่น สมชาย ใจดี"
                    variant="bordered"
                    isInvalid={!!errors.name}
                    errorMessage={errors.name?.message}
                    radius="small"
                  />

                  <Input
                    {...register("username")}
                    label="ชื่อผู้ใช้ (Username)"
                    placeholder="เช่น somchai"
                    variant="bordered"
                    isInvalid={!!errors.username}
                    errorMessage={errors.username?.message}
                    radius="small"
                  />

                  <Input
                    {...register("email")}
                    label="อีเมล"
                    placeholder="เช่น somchai@example.com"
                    variant="bordered"
                    isInvalid={!!errors.email}
                    errorMessage={errors.email?.message}
                    radius="small"
                  />

                  <Input
                    {...register("password")}
                    label={isEditMode ? "รหัสผ่านใหม่ (ปล่อยว่างถ้าไม่เปลี่ยน)" : "รหัสผ่าน"}
                    placeholder={isEditMode ? "ตั้งรหัสผ่านใหม่..." : "กำหนดรหัสผ่านเบื้องต้น"}
                    variant="bordered"
                    type={isVisible ? "text" : "password"}
                    isInvalid={!!errors.password}
                    errorMessage={errors.password?.message}
                    radius="small"
                    endContent={
                      <button className="focus:outline-none" type="button" onClick={() => setIsVisible(!isVisible)}>
                        {isVisible ? (
                          <EyeOff className="text-xl text-default-400 pointer-events-none" />
                        ) : (
                          <Eye className="text-xl text-default-400 pointer-events-none" />
                        )}
                      </button>
                    }
                  />

                  <Select
                    {...register("role")}
                    label="สิทธิ์การใช้งาน (Role)"
                    variant="bordered"
                    isInvalid={!!errors.role}
                    errorMessage={errors.role?.message}
                    defaultSelectedKeys={["BOOKER"]}
                    radius="small"
                  >
                    <SelectItem key="BOOKER" value="BOOKER">ผู้ใช้งานทั่วไป (BOOKER)</SelectItem>
                    <SelectItem key="ADMIN" value="ADMIN">ผู้ดูแลระบบ (ADMIN)</SelectItem>
                  </Select>
                </form>
              </ModalBody>
              <ModalFooter>
                <Button color="default" variant="light" onPress={onClose}>
                  ยกเลิก
                </Button>
                <Button type="submit" form="user-form" color="primary" isLoading={isSubmitting}>
                  {isEditMode ? "บันทึกการแก้ไข" : "บันทึกข้อมูล"}
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteOpen} onOpenChange={onDeleteOpenChange} size="md">
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">ยืนยันการลบผู้ใช้งาน</ModalHeader>
              <ModalBody>
                <p>คุณต้องการลบผู้ใช้งาน <span className="font-bold">{userToDelete?.name}</span> ใช่หรือไม่?</p>
                <div className="p-3 bg-danger-soft border border-danger-coral/20 rounded-medium text-danger-coral text-sm mt-2">
                  <p className="font-semibold">ข้อควรระวัง:</p>
                  <p>ข้อมูลการจองทั้งหมดที่เกี่ยวข้องกับผู้ใช้งานรายนี้จะถูกลบออกจากระบบอย่างถาวรและไม่สามารถกู้คืนได้</p>
                </div>
              </ModalBody>
              <ModalFooter>
                <Button color="default" variant="light" onPress={onClose}>
                  ยกเลิก
                </Button>
                <Button color="danger" onPress={handleDeleteUser} isLoading={isDeleting}>
                  ยืนยันการลบ
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
