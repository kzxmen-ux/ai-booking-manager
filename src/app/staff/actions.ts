"use server";

import { revalidatePath } from "next/cache";

import {
  assignServiceToStaff,
  removeServiceFromStaff,
} from "@/lib/staff/staff-services";
import {
  createStaffMember,
  getStaffMemberById,
  setStaffMemberActive,
  updateStaffMember,
} from "@/lib/staff/staff";

export interface StaffFormInput {
  displayName: string;
  isActive: boolean;
  phone?: string | null;
  roleTitle?: string | null;
}

function revalidateBusinessSetup() {
  revalidatePath("/staff");
}

export async function createStaffMemberAction(input: StaffFormInput) {
  const result = await createStaffMember({
    ...input,
    organizationMemberId: null,
  });

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function updateStaffMemberAction(
  staffMemberId: string,
  input: Omit<StaffFormInput, "isActive">,
) {
  const current = await getStaffMemberById(staffMemberId);

  if (current.kind !== "success") return current;

  const result = await updateStaffMember(staffMemberId, {
    ...input,
    organizationMemberId: current.data.organizationMemberId,
  });

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function setStaffMemberActiveAction(staffMemberId: string, isActive: boolean) {
  const result = await setStaffMemberActive(staffMemberId, isActive);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function assignServiceAction(staffMemberId: string, serviceId: string) {
  const result = await assignServiceToStaff(staffMemberId, serviceId);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function removeServiceAction(staffMemberId: string, serviceId: string) {
  const result = await removeServiceFromStaff(staffMemberId, serviceId);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}
