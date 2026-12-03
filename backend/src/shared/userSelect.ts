export const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  profileImage: true,
  roleId: true,
  isActive: true,
  isVerified: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  role: {
    select: {
      id: true,
      name: true,
      description: true,
      isSystem: true,
      isActive: true,
    },
  },
};

export function toPublicUser(user) {
  if (!user) return null;
  const { password, role, ...safeUser } = user;
  return {
    ...safeUser,
    role: role
      ? {
          id: role.id,
          name: role.name,
          description: role.description,
          isSystem: role.isSystem,
          isActive: role.isActive,
        }
      : undefined,
  };
}
