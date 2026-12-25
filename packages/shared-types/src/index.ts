export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: { path: string[]; message: string }[];
  };
}
export interface PageMeta {
  page: number;
  limit: number;
  total: number;
}
export interface ApiResponse<T> {
  data: T;
  meta?: PageMeta;
}
export interface Branch {
  _id: string;
  name: string;
  code: string;
  address: string;
  operatingHours: string;
  deliveryZones: string[];
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  active: boolean;
}
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  branchIds: string[];
  permissions: string[];
}
