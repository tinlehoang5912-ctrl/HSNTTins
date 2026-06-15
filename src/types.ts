export interface GlobalSettings {
  logoUrl?: string;
  backgroundImageUrl?: string;
  backgroundOpacity?: number;
  primaryColor?: string;
  gradientColor1?: string;
  gradientOpacity1?: number;
  gradientColor2?: string;
  gradientOpacity2?: number;
  gradientType?: 'linear' | 'radial' | 'rectang' | 'path';
}

export interface Project {
  id?: string;
  name: string;
  ownerId: string;
  createdAt: number;
  backgroundImageUrl?: string;
  logoUrl?: string;
  location?: string;
  index?: number;
  visibility?: 'private' | 'public' | 'shared';
  sharedWith?: string[]; // Array of user emails
  projectCode?: string;
}

export interface Package {
  id?: string;
  projectId: string;
  ownerId: string; // Added for security rules
  name: string;
  createdAt: number;
  index?: number;
  backgroundImageUrl?: string;
  logoUrl?: string;
}

export interface ConstructionItem {
  id?: string;
  packageId: string;
  ownerId: string; // Added for security rules
  name: string;
  details?: string;
  createdAt: number;
  index?: number;
  backgroundImageUrl?: string;
  logoUrl?: string;
}

export interface ProjectInfo {
  id?: string;
  projectId: string; // Link to Project
  packageId: string; // Link to Package
  itemId: string;    // Link to ConstructionItem
  projectName: string;
  packageName: string;
  categoryName: string; // Hạng mục
  location: string;
  contractNumber: string;
  investor: string;
  bqlda: string;
  tvgs: string;
  contractor: string;
  clientLogoUrl?: string;
  contractorLogoUrl?: string;
  clientSigner?: string;
  tvgsSigner?: string;
  contractorSigner?: string;
  prefix?: string;
  province?: string;
  inspectionMinutesLayout?: 'v1' | 'v2';
  checklistColumns?: 2 | 3;
  autoTickPass?: boolean;
}

export interface DataTable {
  id?: string;
  itemId: string;
  ownerId: string;
  name: string;
  module: "work" | "material";
  createdAt: number;
}

export interface QuantityItem {
  id: string;
  name: string;
  specification: string;
  unit: string;
  quantity: number;
  notes: string;
}

export interface InspectionRow {
  id?: string;
  itemCode: string; // Tên công việc / tên vật liệu
  subZone?: string; // Tên phân khu nhỏ hơn (ví dụ Zone 1)
  zoneCode: string; // Phân đoạn/Tầng/Trục
  docNumber: string;
  areaName: string;
  inspectionDate: string;
  inspectionTime?: string; // Giờ bắt đầu
  endTime?: string; // Giờ kết thúc
  clientRep: string;
  tvgsRep: string;
  contractorRep: string;
  drawingCode?: string;
  status: "Nháp" | "Chờ duyệt" | "Đã duyệt" | "Từ chối";
  index: number; // For reference selection (e.g., row 4)
  quantityDetails?: QuantityItem[];
  customMaterialName?: string;
}

export interface Mapping {
  id?: string;
  code: string;
  name: string;
  type: "item" | "zone";
  module?: "work" | "material";
  standard?: string;
  clientSigner?: string;
  tvgsSigner?: string;
  contractorSigner?: string;
}

export interface ChecklistItem {
  task: string;
  basis: string;
  method: string;
}

export interface ChecklistContent {
  itemCode: string;
  contents: ChecklistItem[];
}
