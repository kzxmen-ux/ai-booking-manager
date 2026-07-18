import { redirect } from "next/navigation";

import { OrganizationAccessState } from "@/features/organizations/components/organization-access-state";
import { StaffView } from "@/features/staff/components/staff-view";
import { getCurrentOrganization } from "@/lib/organizations/current-organization";
import { listServices } from "@/lib/services/services";
import { listAssignedServices } from "@/lib/staff/staff-services";
import { listStaffMembers } from "@/lib/staff/staff";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const organization = await getCurrentOrganization();

  if (organization.kind === "unauthenticated") redirect("/sign-in");
  if (organization.kind === "onboarding-required") redirect("/onboarding");

  if (organization.kind !== "resolved") {
    return (
      <OrganizationAccessState
        kind={organization.kind === "resolution-required" ? organization.kind : "unavailable"}
      />
    );
  }

  const [staffResult, servicesResult] = await Promise.all([
    listStaffMembers(),
    listServices(),
  ]);
  const staff = staffResult.kind === "success" ? staffResult.data : [];
  const assignmentResults = await Promise.all(
    staff.map(async (member) => [member.id, await listAssignedServices(member.id)] as const),
  );
  const assignedServices = Object.fromEntries(
    assignmentResults.map(([staffMemberId, result]) => [
      staffMemberId,
      result.kind === "success" ? result.data : [],
    ]),
  );
  const assignmentsFailed = assignmentResults.some(([, result]) => result.kind !== "success");

  return (
    <StaffView
      assignedServices={assignedServices}
      canManage={organization.context.membership.role === "owner"}
      loadFailed={
        staffResult.kind !== "success" ||
        servicesResult.kind !== "success" ||
        assignmentsFailed
      }
      services={servicesResult.kind === "success" ? servicesResult.data : []}
      staff={staff}
    />
  );
}
