"use server";

import { revalidatePath } from "next/cache";

import {
  createService,
  setServiceActive,
  updateService,
} from "@/lib/services/services";
import type { ServiceInput } from "@/lib/services/types";

function revalidateBusinessSetup() {
  revalidatePath("/services");
  revalidatePath("/staff");
}

export async function createServiceAction(input: ServiceInput) {
  const result = await createService(input);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function updateServiceAction(serviceId: string, input: ServiceInput) {
  const result = await updateService(serviceId, input);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}

export async function setServiceActiveAction(serviceId: string, isActive: boolean) {
  const result = await setServiceActive(serviceId, isActive);

  if (result.kind === "success") revalidateBusinessSetup();
  return result;
}
