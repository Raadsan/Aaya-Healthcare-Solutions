export type PageMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  unread?: number;
  counts?: Record<string, number>;
};

export type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  meta?: PageMeta;
};

export type AccessFlags = {
  canView: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
};

export type MenuAccess = AccessFlags & {
  id: number;
  key: string;
  title: string;
  description?: string | null;
  url: string | null;
  icon: string | null;
  order?: number | null;
  module?: string | null;
  submenus: Array<
    AccessFlags & {
      id: number;
      key: string;
      title: string;
      url: string | null;
    }
  >;
};

export type Profile = {
  user: AuthUser;
  customerId: number | null;
  menus: MenuAccess[];
};

export type AuthUser = {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  profileImage?: string | null;
  roleId?: number;
  isActive?: boolean;
  isVerified?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  role?: {
    id: number;
    name: string;
    description?: string | null;
    isSystem?: boolean;
    isActive?: boolean;
  };
};

export type AuthCustomer = {
  id: number;
  customerCode: string;
  name: string;
  email: string | null;
} | null;

export type Branding = {
  companyName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
  customerId: number | null;
  customer: AuthCustomer;
};
