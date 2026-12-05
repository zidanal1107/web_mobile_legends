export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export type UserRole = "customer" | "seller" | "joki" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  avatarUrl?: string | null;
  createdAt?: string;
}

export interface AuthPayload {
  user: User;
  accessToken: string;
}

export interface SiteImageItem {
  id: string;
  filePath: string;
  altText?: string | null;
}

export type SiteImagesMap = Record<string, SiteImageItem | undefined>;

export interface Banner {
  id: string;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  linkUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface Game {
  id: string;
  gameCode: string;
  name: string;
  publisher?: string | null;
  iconUrl?: string | null;
  coverUrl?: string | null;
  isActive: boolean;
}

export interface DiamondPackage {
  id: string;
  name: string;
  amount: number;
  bonus?: number;
  price: number;
  image?: string | null;
  badge?: string | null;
  sortOrder: number;
}

export interface GameDiamondPackagesResponse extends Game {
  diamondPackages: DiamondPackage[];
}

export interface JokiPackage {
  id: string;
  name: string;
  description?: string | null;
  rankFrom: string;
  rankTo: string;
  price: number;
  image?: string | null;
  sortOrder: number;
}

export interface GameJokiPackagesResponse extends Game {
  jokiPackages: JokiPackage[];
}

export interface PaymentMethod {
  id: string;
  code: string;
  name: string;
  category: string; // e.g., QRIS, E-WALLET, VIRTUAL_ACCOUNT
  logoUrl?: string | null;
  feeFlat?: number;
  feePercent?: number;
  isActive: boolean;
}

export interface Testimonial {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: { name: string };
  orderType?: string;
}

export interface OrderTrackResult {
  orderCode: string;
  type: "topup" | "joki" | "marketplace";
  status: string;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
  paymentStatus?: string;
  itemName?: string;
  progress?: Array<{
    id: string;
    note: string;
    imageUrl?: string | null;
    createdAt: string;
  }>;
}