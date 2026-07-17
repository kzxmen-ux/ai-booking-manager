export interface StaffMemberInput {
  displayName: string;
  isActive?: boolean;
  organizationMemberId?: string | null;
  phone?: string | null;
  roleTitle?: string | null;
}

export interface StaffMemberUpdateInput {
  displayName: string;
  organizationMemberId?: string | null;
  phone?: string | null;
  roleTitle?: string | null;
}

export interface StaffMember {
  createdAt: string;
  displayName: string;
  id: string;
  isActive: boolean;
  organizationId: string;
  organizationMemberId: string | null;
  phone: string | null;
  roleTitle: string | null;
  updatedAt: string;
}
