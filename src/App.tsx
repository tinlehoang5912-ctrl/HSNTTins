/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from "react";
import { useState, useEffect, useRef, Component, ReactNode } from "react";
import { flushSync } from "react-dom";
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs,
  onSnapshot, 
  query, 
  where,
  orderBy, 
  addDoc, 
  deleteDoc, 
  updateDoc,
  writeBatch,
  collectionGroup,
  or,
  limit
} from "firebase/firestore";
import { onAuthStateChanged, User } from "firebase/auth";
import { db, auth, loginWithGoogle, logout, handleFirestoreError, OperationType, isQuotaExceeded, safeWrite } from "./firebase";
import { Project, Package, ConstructionItem, DataTable, ProjectInfo, InspectionRow, Mapping, ChecklistContent, ChecklistItem, GlobalSettings } from "./types";
import { extractMaterialDataFromImages, extractMaterialDataFromImage } from "./services/aiService";
import * as XLSX from "xlsx";

// App component start
import { cn, compressImage, delay } from "./lib/utils";

export const getGradientString = (settings: GlobalSettings) => {
  const c1 = settings.gradientColor1 || settings.primaryColor || '#1e3a8a';
  const o1 = settings.gradientOpacity1 ?? 1;
  const c2 = settings.gradientColor2 || '#2563eb';
  const o2 = settings.gradientOpacity2 ?? 1;
  const type = settings.gradientType || 'linear';

  const hexToRgba = (hex: string, opacity: number) => {
    const r = parseInt(hex.slice(1, 3), 16) || 0;
    const g = parseInt(hex.slice(3, 5), 16) || 0;
    const b = parseInt(hex.slice(5, 7), 16) || 0;
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  const rgba1 = hexToRgba(c1, o1);
  const rgba2 = hexToRgba(c2, o2);

  switch (type) {
    case 'linear':
      return `linear-gradient(135deg, ${rgba1}, ${rgba2})`;
    case 'radial':
      return `radial-gradient(circle, ${rgba1}, ${rgba2})`;
    case 'rectang':
      return `linear-gradient(to bottom right, ${rgba1}, ${rgba2})`;
    case 'path':
      return `conic-gradient(from 0deg, ${rgba1}, ${rgba2}, ${rgba1})`;
    default:
      return `linear-gradient(135deg, ${rgba1}, ${rgba2})`;
  }
};
import { 
  BarChart3,
  FileSpreadsheet,
  LayoutDashboard, 
  Layout,
  Database, 
  Settings, 
  Plus, 
  Trash2, 
  Download, 
  Printer, 
  ChevronRight, 
  ChevronLeft, 
  Save, 
  RefreshCw,
  LogOut,
  User as UserIcon,
  Image as ImageIcon,
  FileText,
  CheckSquare,
  Eye,
  Table as TableIcon,
  X,
  Loader2,
  FileCheck,
  ClipboardCheck,
  FileSearch,
  Zap,
  Sparkles,
  ChevronDown,
  ChevronUp,
  ArrowUpDown,
  Copy,
  Hash,
  Briefcase,
  Package as PackageIcon,
  Layers,
  FolderPlus,
  ArrowLeft,
  Check,
  Upload,
  Menu,
  Library,
  Search,
  History,
  CheckCircle,
  Info,
  Tag,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Users
} from "lucide-react";
import { generateChecklist, generateProjectItems } from "./services/geminiService";

import { format } from "date-fns";

import { PROJECT_TEMPLATES } from "./constants/projectTemplates";
import { Dashboard } from "./components/Dashboard";
import { RequestForm, InspectionMinutes, InspectionMinutesV2, ChecklistForm, CoverTemplate } from "./components/PrintTemplates";
import { QuantityTable } from "./components/QuantityTable";
import { NTVLTemplate, RequestForm as NTVLRequestForm, InspectionMinutes as NTVLInspectionMinutes } from "./components/NTVLTemplate";
import { HierarchyGrid } from "./components/HierarchyGrid";
import { Intro } from "./components/Intro";
import { motion, AnimatePresence } from "motion/react";

// --- Helpers ---
const sanitizeId = (id: string) => id.trim().replace(/\//g, '_');

// --- Error Boundary ---

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: any;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      let errorMessage = "Đã có lỗi xảy ra.";
      if (this.state.error && this.state.error.message) {
        try {
          const parsed = JSON.parse(this.state.error.message);
          if (parsed.error) {
            errorMessage = `Lỗi Firestore: ${parsed.error} (${parsed.operationType} at ${parsed.path})`;
          } else {
            errorMessage = this.state.error.message;
          }
        } catch (e) {
          errorMessage = this.state.error.message;
        }
      } else {
        errorMessage = String(this.state.error);
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center space-y-4 border border-red-100">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <X size={32} />
            </div>
            <h1 className="text-xl font-bold text-gray-800">Rất tiếc, đã có lỗi xảy ra</h1>
            <p className="text-gray-600 text-sm">{errorMessage}</p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-all"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// --- Components ---

const ProjectSetup = ({ 
  projectInfo, 
  onSave 
}: { 
  projectInfo: ProjectInfo | null, 
  onSave: (info: ProjectInfo) => void 
}) => {
  const [formData, setFormData] = useState<ProjectInfo>(() => {
    const initial = projectInfo || {
      projectId: "",
      packageId: "",
      itemId: "",
      projectName: "",
      packageName: "",
      categoryName: "",
      location: "",
      contractNumber: "",
      investor: "",
      bqlda: "",
      tvgs: "",
      contractor: "",
      clientLogoUrl: "",
      contractorLogoUrl: "",
      clientSigner: "",
      tvgsSigner: "",
      contractorSigner: "",
      prefix: "",
      province: "Tây Ninh",
      inspectionMinutesLayout: "v1",
      checklistColumns: 3 as 2 | 3
    };
    return { ...initial, checklistColumns: initial.checklistColumns || 3 };
  });

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'clientLogoUrl' | 'contractorLogoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedBase64 = await compressImage(file, 400, 400, 0.8); // Logos can be smaller
      setFormData(prev => ({ ...prev, [field]: compressedBase64 }));
    } catch (err) {
      console.error("Failed to compress logo", err);
      alert("Không thể nén ảnh logo. Vui lòng thử lại.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 sm:p-10 rounded-3xl shadow-2xl border border-slate-100 animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 sm:gap-4 mb-6 sm:mb-8 border-b pb-4 sm:pb-6">
            <div className="p-2 sm:p-3 text-primary rounded-2xl shrink-0" style={{ background: 'var(--theme-gradient)' }}>
              <Settings size={24} className="text-white sm:w-8 sm:h-8" />
            </div>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-2xl font-bold text-slate-800 tracking-tight uppercase whitespace-nowrap overflow-hidden text-ellipsis">Thông Tin Chung Dự Án</h2>
          <p className="text-[10px] sm:text-sm text-slate-400 font-medium truncate">Cấu hình các thông tin cơ bản hiển thị trên hồ sơ</p>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mã Prefix Hồ Sơ</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-bold text-primary"
              placeholder="VD: TSLA4"
              value={formData.prefix || ""}
              onChange={e => setFormData({...formData, prefix: e.target.value})}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tên dự án</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.projectName || ""}
              onChange={e => setFormData({...formData, projectName: e.target.value})}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tên gói thầu</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.packageName || ""}
              onChange={e => setFormData({...formData, packageName: e.target.value})}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Hạng mục</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.categoryName || ""}
              onChange={e => setFormData({...formData, categoryName: e.target.value})}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Địa điểm</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.location || ""}
              onChange={e => setFormData({...formData, location: e.target.value})}
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Số hợp đồng</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.contractNumber || ""}
              onChange={e => setFormData({...formData, contractNumber: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Chủ đầu tư</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.investor || ""}
              onChange={e => setFormData({...formData, investor: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ban quản lý dự án</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.bqlda || ""}
              onChange={e => setFormData({...formData, bqlda: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tư vấn giám sát</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.tvgs || ""}
              onChange={e => setFormData({...formData, tvgs: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nhà thầu thi công</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.contractor || ""}
              onChange={e => setFormData({...formData, contractor: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Logo CĐT</label>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center overflow-hidden">
                {formData.clientLogoUrl ? (
                  <img src={formData.clientLogoUrl} className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <Upload size={20} className="text-slate-300" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium text-xs"
                  value={formData.clientLogoUrl || ""}
                  onChange={e => setFormData({...formData, clientLogoUrl: e.target.value})}
                  placeholder="Dán URL logo hoặc tải lên..."
                />
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-all">
                  <Upload size={14} /> Tải lên logo
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleLogoUpload(e, 'clientLogoUrl')} />
                </label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Logo Nhà Thầu</label>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-center overflow-hidden">
                {formData.contractorLogoUrl ? (
                  <img src={formData.contractorLogoUrl} className="h-full w-full object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <Upload size={20} className="text-slate-300" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium text-xs"
                  value={formData.contractorLogoUrl || ""}
                  onChange={e => setFormData({...formData, contractorLogoUrl: e.target.value})}
                  placeholder="Dán URL logo hoặc tải lên..."
                />
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-widest cursor-pointer transition-all">
                  <Upload size={14} /> Tải lên logo
                  <input type="file" className="hidden" accept="image/*" onChange={(e) => handleLogoUpload(e, 'contractorLogoUrl')} />
                </label>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Người Ký - CĐT/BQLDA</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.clientSigner || ""}
              onChange={e => setFormData({...formData, clientSigner: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Người Ký - TVGS</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.tvgsSigner || ""}
              onChange={e => setFormData({...formData, tvgsSigner: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Người Ký - Nhà Thầu</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.contractorSigner || ""}
              onChange={e => setFormData({...formData, contractorSigner: e.target.value})}
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tỉnh/Thành Phố (Hiển thị trên BB)</label>
            <input 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.province || ""}
              onChange={e => setFormData({...formData, province: e.target.value})}
              placeholder="VD: Tây Ninh"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Layout Biên Bản Nghiệm Thu</label>
            <select 
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary focus:bg-white transition-all outline-none font-medium"
              value={formData.inspectionMinutesLayout || "v1"}
              onChange={e => setFormData({...formData, inspectionMinutesLayout: e.target.value as 'v1' | 'v2'})}
            >
              <option value="v1">Layout 1 (Mặc định)</option>
              <option value="v2">Layout 2 (Mới - Theo ảnh)</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Số cột Checklist (Bảng kết quả)</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({...formData, checklistColumns: 2})}
                className={cn(
                  "p-3 rounded-xl border-2 transition-all font-bold text-xs uppercase tracking-widest",
                  formData.checklistColumns === 2 
                    ? "bg-primary/10 border-primary text-primary shadow-lg shadow-primary/10" 
                    : "bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300"
                )}
              >
                Checklist 2 cột
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, checklistColumns: 3})}
                className={cn(
                  "p-3 rounded-xl border-2 transition-all font-bold text-xs uppercase tracking-widest",
                  formData.checklistColumns === 3 
                    ? "bg-primary/10 border-primary text-primary shadow-lg shadow-primary/10" 
                    : "bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300"
                )}
              >
                Checklist 3 cột
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tự động Tick "Đạt" Checklist</label>
            <div className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <button
                type="button"
                onClick={() => setFormData({...formData, autoTickPass: !formData.autoTickPass})}
                className={cn(
                  "relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none",
                  formData.autoTickPass ? "bg-primary" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                    formData.autoTickPass ? "translate-x-6" : "translate-x-1"
                  )}
                />
              </button>
              <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                {formData.autoTickPass ? "Đang Bật" : "Đang Tắt"}
              </span>
            </div>
          </div>
        </div>
        <div className="pt-6 border-t">
          <button 
            type="submit"
            className="w-full text-white py-4 rounded-2xl font-bold hover:opacity-90 transition-all flex items-center justify-center gap-3 shadow-xl shadow-primary/20"
            style={{ background: 'var(--theme-gradient)' }}
          >
            <Save size={20} />
            LƯU THÔNG TIN DỰ ÁN
          </button>
        </div>
      </form>
    </div>
  );
};

const CellInput = ({ value, onChange, type = "text", className, placeholder }: { value: string, onChange: (val: string) => void, type?: string, className?: string, placeholder?: string }) => {
  const [localValue, setLocalValue] = useState(value || "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setLocalValue(value || "");
  }, [value]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [localValue]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setLocalValue(e.target.value);
  };

  const handleBlur = () => {
    if (localValue !== value) {
      onChange(localValue);
    }
  };

  return (
    <textarea
      ref={textareaRef}
      className={cn(
        "bg-transparent outline-none focus:bg-white p-1.5 rounded-md transition-all border border-transparent focus:border-primary/30 w-full text-slate-700 font-medium resize-none overflow-hidden min-h-[32px] block leading-relaxed", 
        className
      )}
      value={localValue}
      placeholder={placeholder}
      onChange={handleChange}
      onBlur={handleBlur}
      rows={1}
    />
  );
};

const CellSelect = ({ value, onChange, options, className }: { value: string, onChange: (val: string) => void, options: { label: string, value: string }[], className?: string }) => {
  return (
    <select
      className={cn("bg-transparent outline-none focus:bg-white p-1.5 cursor-pointer text-xs font-bold text-primary rounded-md border border-transparent focus:border-primary/30 transition-all w-full", className)}
      value={value || ""}
      onChange={e => onChange(e.target.value)}
    >
      <option value="">-- Chọn --</option>
      {options.map((opt, idx) => (
        <option key={idx} value={opt.value}>{opt.value} - {opt.label}</option>
      ))}
    </select>
  );
};

const DataGrid = ({ 
  data, 
  mappings,
  onAddRow, 
  onUpdateRow, 
  onDeleteRow,
  onOpenFullView,
  onExportList,
  onPrintRange,
  onPrintNTVL,
  onPrintCover,
  onPreviewForm,
  onClearData,
  onImportExcel,
  onUploadImages,
  isUploadingImages,
  uploadProgress,
  showQuantityTable,
  onRowClick,
  module,
  user,
  selectedProjectId,
  selectedPackageId,
  selectedItemId,
  selectedTableId,
  setData,
  checklistColumns,
  setChecklistColumns,
  autoTickPass,
  setAutoTickPass
}: { 
  data: InspectionRow[], 
  mappings: Mapping[],
  onAddRow: () => void,
  onUpdateRow: (id: string, updates: Partial<InspectionRow>) => void,
  onDeleteRow: (id: string) => void,
  onOpenFullView: () => void,
  onExportList: () => void,
  onPrintRange: () => void,
  onPrintNTVL: (id: string) => void,
  onPrintCover: () => void,
  onPreviewForm: (id: string, type: "docs" | "ntvl") => void,
  onClearData?: () => void,
  onImportExcel?: () => void,
  onUploadImages: (files: FileList | null) => void,
  isUploadingImages: boolean,
  uploadProgress: { current: number, total: number },
  showQuantityTable?: boolean,
  onRowClick?: (row: InspectionRow) => void,
  module: "work" | "material",
  user: User | null,
  selectedProjectId: string | null,
  selectedPackageId: string | null,
  selectedItemId: string | null,
  selectedTableId: string | null,
  setData: React.Dispatch<React.SetStateAction<InspectionRow[]>>,
  checklistColumns: 2 | 3,
  setChecklistColumns: (cols: 2 | 3) => void,
  autoTickPass: boolean,
  setAutoTickPass: (val: boolean) => void
}) => {
  const [groupBy, setGroupBy] = useState<"none" | "itemCode" | "zoneCode">("none");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [expandedQuantityRows, setExpandedQuantityRows] = useState<Record<string, boolean>>({});
  const [selectedRows, setSelectedRows] = useState<string[]>([]);

  const itemOptions = React.useMemo(() => 
    mappings.filter(m => m.type === "item" && m.module === module).map(m => ({ label: m.name, value: m.code })),
    [mappings, module]
  );

  const zoneOptions = React.useMemo(() => 
    mappings.filter(m => m.type === "zone" && m.module === module).map(m => ({ label: m.name, value: m.code })),
    [mappings, module]
  );

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupKey]: prev[groupKey] === false ? true : false }));
  };

  const groupedData = React.useMemo(() => {
    if (groupBy === "none") return { "Tất cả": data };
    
    const groups: Record<string, InspectionRow[]> = {};
    data.forEach(row => {
      const key = row[groupBy] || "Chưa phân loại";
      if (!groups[key]) groups[key] = [];
      groups[key].push(row);
    });
    return groups;
  }, [data, groupBy]);

  const toggleSelectRow = (id: string) => {
    setSelectedRows(prev => prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedRows.length === data.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(data.map(r => r.id!));
    }
  };

  const toggleQuantity = (id: string) => {
    setExpandedQuantityRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleBulkUpdateStatus = async (status: InspectionRow["status"]) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    
    // Update local state immediately
    setData(prev => prev.map(row => selectedRows.includes(row.id!) ? { ...row, status } : row));
    
    try {
      // Process in chunks of 500 (Firestore batch limit)
      const chunkSize = 500;
      for (let i = 0; i < selectedRows.length; i += chunkSize) {
        const chunk = selectedRows.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        
        for (const id of chunk) {
          const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
          batch.update(doc(db, path), { status });
        }
        
        await safeWrite(() => batch.commit());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`);
    }
    
    setSelectedRows([]);
  };

  const handleFillDown = async () => {
    if (selectedRows.length < 2) return;
    const firstRowId = selectedRows[0];
    const firstRow = data.find(r => r.id === firstRowId);
    if (!firstRow) return;
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;

    const updates = {
      itemCode: firstRow.itemCode,
      zoneCode: firstRow.zoneCode,
      areaName: firstRow.areaName,
      inspectionDate: firstRow.inspectionDate,
      clientRep: firstRow.clientRep,
      tvgsRep: firstRow.tvgsRep,
      contractorRep: firstRow.contractorRep,
      status: firstRow.status,
      drawingCode: firstRow.drawingCode || "",
      customMaterialName: firstRow.customMaterialName || ""
    };

    // Update local state immediately
    const idsToUpdate = selectedRows.slice(1);
    setData(prev => prev.map(row => idsToUpdate.includes(row.id!) ? { ...row, ...updates } : row));

    try {
      const chunkSize = 500;
      for (let i = 0; i < idsToUpdate.length; i += chunkSize) {
        const chunk = idsToUpdate.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        
        for (const id of chunk) {
          const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
          batch.update(doc(db, path), updates);
        }
        
        await safeWrite(() => batch.commit());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`);
    }

    setSelectedRows([]);
    alert(`Đã sao chép dữ liệu từ dòng đầu tiên xuống ${idsToUpdate.length} dòng còn lại.`);
  };

  const handleSeriesFill = async () => {
    if (selectedRows.length < 2) return;
    const firstRowId = selectedRows[0];
    const firstRow = data.find(r => r.id === firstRowId);
    if (!firstRow) return;
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;

    const numMatch = firstRow.docNumber.match(/(\d+)/);
    if (!numMatch) {
      alert("Số hiệu hồ sơ của dòng đầu tiên phải chứa số để thực hiện Series Fill.");
      return;
    }

    const startNumStr = numMatch[0];
    const prefix = firstRow.docNumber.substring(0, numMatch.index);
    const suffix = firstRow.docNumber.substring(numMatch.index! + startNumStr.length);
    const startNum = parseInt(startNumStr);

    const idsToUpdate = selectedRows.slice(1);
    
    // Update local state immediately
    setData(prev => prev.map(row => {
      const idx = idsToUpdate.indexOf(row.id!);
      if (idx !== -1) {
        const nextNum = (startNum + idx + 1).toString().padStart(startNumStr.length, '0');
        return { ...row, docNumber: prefix + nextNum + suffix };
      }
      return row;
    }));

    try {
      const chunkSize = 500;
      for (let i = 0; i < idsToUpdate.length; i += chunkSize) {
        const chunk = idsToUpdate.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        
        for (let j = 0; j < chunk.length; j++) {
          const id = chunk[j];
          const globalIdx = i + j;
          const nextNum = (startNum + globalIdx + 1).toString().padStart(startNumStr.length, '0');
          const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
          batch.update(doc(db, path), { docNumber: prefix + nextNum + suffix });
        }
        
        await safeWrite(() => batch.commit());
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`);
    }

    setSelectedRows([]);
    alert(`Đã tự động tăng số hiệu hồ sơ cho ${idsToUpdate.length} dòng.`);
  };

  const handleFlashFill = async () => {
    if (selectedRows.length < 2) return;
    const firstRowId = selectedRows[0];
    const firstRow = data.find(r => r.id === firstRowId);
    if (!firstRow) return;
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;

    // Try to find a number at the end first (most common)
    let match = firstRow.areaName.match(/(\d+)$/);
    
    // If no number at end, try anywhere
    if (!match) {
      match = firstRow.areaName.match(/(\d+)/);
    }

    if (match) {
      const numStr = match[0];
      const startNum = parseInt(numStr);
      const prefix = firstRow.areaName.substring(0, match.index);
      const suffix = firstRow.areaName.substring(match.index! + numStr.length);
      
      const idsToUpdate = selectedRows.slice(1);
      
      // Update local state immediately
      setData(prev => prev.map(row => {
        const idx = idsToUpdate.indexOf(row.id!);
        if (idx !== -1) {
          const nextNum = (startNum + idx + 1).toString().padStart(numStr.length, '0');
          return { ...row, areaName: prefix + nextNum + suffix };
        }
        return row;
      }));

      try {
        const chunkSize = 500;
        for (let i = 0; i < idsToUpdate.length; i += chunkSize) {
          const chunk = idsToUpdate.slice(i, i + chunkSize);
          const batch = writeBatch(db);
          
          for (let j = 0; j < chunk.length; j++) {
            const id = chunk[j];
            const globalIdx = i + j;
            const nextNum = (startNum + globalIdx + 1).toString().padStart(numStr.length, '0');
            const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
            batch.update(doc(db, path), { areaName: prefix + nextNum + suffix });
          }
          
          await safeWrite(() => batch.commit());
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`);
      }

      setSelectedRows([]);
      alert(`Đã Flash Fill tên khu vực cho ${idsToUpdate.length} dòng.`);
    } else {
      alert("Flash Fill hiện tại chỉ hỗ trợ tăng số trong tên 'Khu Vực Nghiệm Thu'.");
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden animate-in fade-in duration-500">
      <div className="p-6 border-b flex justify-between items-center bg-slate-50/50 flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 text-primary rounded-xl" style={{ background: 'var(--theme-gradient)' }}>
            <TableIcon size={20} className="text-white" />
          </div>
          <h2 className="font-bold text-slate-800 uppercase tracking-tight">Bảng Dữ Liệu Hồ Sơ</h2>
        </div>
        
        <div className="flex gap-3 items-center flex-wrap">
          {selectedRows.length > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl border border-primary/10 animate-in zoom-in duration-200" style={{ background: 'color-mix(in srgb, var(--theme-color), transparent 90%)' }}>
              <span className="text-xs text-slate-900 font-bold uppercase tracking-wider">Đã chọn {selectedRows.length}:</span>
              <div className="flex gap-2">
                <select 
                  className="bg-white border border-primary/20 text-xs outline-none font-bold text-primary cursor-pointer px-3 py-1.5 rounded-xl shadow-sm focus:ring-2 focus:ring-primary/20"
                  onChange={e => handleBulkUpdateStatus(e.target.value as any)}
                  value=""
                >
                  <option value="" disabled>Trạng thái...</option>
                  <option value="Nháp">Thành Nháp</option>
                  <option value="Chờ duyệt">Thành Chờ duyệt</option>
                  <option value="Đã duyệt">Thành Đã duyệt</option>
                  <option value="Từ chối">Thành Từ chối</option>
                </select>
                <button 
                  onClick={handleFillDown}
                  className="bg-white border border-primary/20 text-[10px] font-bold text-primary px-3 py-1.5 rounded-xl hover:text-white transition-all flex items-center gap-1.5 shadow-sm uppercase tracking-wider hover:bg-[var(--theme-color)]"
                  title="Sao chép giá trị từ dòng đầu tiên xuống các dòng khác"
                >
                  <Copy size={12} /> Fill Down
                </button>
                <button 
                  onClick={handleSeriesFill}
                  className="bg-white border border-primary/20 text-[10px] font-bold text-primary px-3 py-1.5 rounded-xl hover:text-white transition-all flex items-center gap-1.5 shadow-sm uppercase tracking-wider hover:bg-[var(--theme-color)]"
                  title="Tự động tăng số hiệu hồ sơ"
                >
                  <Hash size={12} /> Series
                </button>
                <button 
                  onClick={handleFlashFill}
                  className="bg-white border border-primary/20 text-[10px] font-bold text-primary px-3 py-1.5 rounded-xl hover:text-white transition-all flex items-center gap-1.5 shadow-sm uppercase tracking-wider hover:bg-[var(--theme-color)]"
                  title="Tự động điền theo mẫu (tăng số ở cuối tên khu vực)"
                >
                  <Zap size={12} /> Flash Fill
                </button>
              </div>
            </div>
          )}
          
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-2xl border shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Nhóm theo:</span>
            <select 
              className="bg-transparent text-xs outline-none font-bold text-primary cursor-pointer"
              value={groupBy}
              onChange={e => setGroupBy(e.target.value as any)}
            >
              <option value="none">Không nhóm</option>
              <option value="itemCode">Hệ (Mã hạng mục)</option>
              <option value="zoneCode">Phân khu (Mã phân khu)</option>
            </select>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-2xl border shadow-inner">
            <button
              onClick={() => setChecklistColumns(2)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                checklistColumns === 2 
                  ? "bg-white text-primary shadow-sm" 
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              2 Cột
            </button>
            <button
              onClick={() => setChecklistColumns(3)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all",
                checklistColumns === 3 
                  ? "bg-white text-primary shadow-sm" 
                  : "text-slate-400 hover:text-slate-600"
              )}
            >
              3 Cột
            </button>
          </div>

          <button
            onClick={() => setAutoTickPass(!autoTickPass)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-2xl border transition-all text-[10px] font-bold uppercase tracking-widest shadow-sm",
              autoTickPass 
                ? "bg-emerald-50 border-emerald-200 text-emerald-600" 
                : "bg-slate-50 border-slate-200 text-slate-400"
            )}
            title="Tự động Tick 'Đạt' cho tất cả các mục trong Checklist"
          >
            <CheckSquare size={16} className={autoTickPass ? "text-emerald-500" : "text-slate-300"} />
            Tick Đạt
          </button>

          <div className="flex gap-2">
            <button 
              onClick={onImportExcel}
              className="bg-amber-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-amber-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-amber-500/20 uppercase tracking-wider"
              title="Nhập dữ liệu từ file Excel (.xlsx, .csv)"
            >
              <FileSpreadsheet size={16} /> Nhập Excel
            </button>

            <button 
              onClick={onClearData}
              className="bg-red-50 text-red-600 px-4 py-2 rounded-2xl text-xs font-bold hover:bg-red-100 flex items-center gap-2 transition-all active:scale-95 border border-red-200 uppercase tracking-wider"
              title="Xóa tất cả dữ liệu trong bảng này"
            >
              <Trash2 size={16} /> Xóa sạch
            </button>
            <button 
              onClick={onExportList}
              className="bg-emerald-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-emerald-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-emerald-500/20 uppercase tracking-wider"
            >
              <Download size={16} /> Xuất Danh Mục
            </button>
            <button 
              onClick={onPrintRange}
              className="bg-purple-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-purple-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-purple-500/20 uppercase tracking-wider"
            >
              <Printer size={16} /> In Theo Dải
            </button>
            <button 
              onClick={onPrintCover}
              className="bg-orange-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-orange-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-orange-500/20 uppercase tracking-wider"
            >
              <FileText size={16} /> In Bìa Hồ Sơ
            </button>
            <button 
              onClick={onOpenFullView}
              className="bg-indigo-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-indigo-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-indigo-500/20 uppercase tracking-wider"
            >
              <Maximize2 size={16} /> Full View
            </button>
            <button 
              onClick={() => {
                if (selectedRows.length === 1) {
                  onPreviewForm(selectedRows[0], module === "material" ? "ntvl" : "docs");
                } else {
                  alert("Vui lòng chọn 1 dòng để xem trước hồ sơ.");
                }
              }}
              disabled={selectedRows.length === 0}
              className={cn(
                "px-4 py-2 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg uppercase tracking-wider",
                selectedRows.length === 1 
                  ? "bg-blue-500 text-white hover:bg-blue-600 shadow-blue-500/20" 
                  : "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
              )}
            >
              <Eye size={16} /> Xem Trước Form
            </button>
            <button 
              onClick={onAddRow}
              className="text-white px-4 py-2 rounded-2xl text-xs font-bold hover:opacity-90 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-primary/20 uppercase tracking-wider"
              style={{ background: 'var(--theme-gradient)' }}
            >
              <Plus size={16} /> Thêm Dòng
            </button>
            <button 
              onClick={() => document.getElementById('image-upload-input')?.click()}
              disabled={isUploadingImages}
              className="bg-amber-500 text-white px-4 py-2 rounded-2xl text-xs font-bold hover:bg-amber-600 flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-amber-500/20 uppercase tracking-wider disabled:opacity-50"
            >
              {isUploadingImages ? <Loader2 size={16} className="animate-spin" /> : <ImageIcon size={16} />} 
              {isUploadingImages 
                ? `Đang xử lý (${uploadProgress.current}/${uploadProgress.total})...` 
                : "Thêm bằng ảnh (AI)"}
            </button>
            <input 
              id="image-upload-input"
              type="file"
              multiple
              accept="image/*"
              className="hidden"
              onChange={(e) => onUploadImages(e.target.files)}
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left border-collapse">
          <thead className="bg-slate-50 text-slate-400 uppercase text-[10px] font-bold tracking-widest border-b">
            <tr>
              <th className="p-4 border-r w-12 text-center">
                <input 
                  type="checkbox" 
                  checked={selectedRows.length === data.length && data.length > 0}
                  onChange={toggleSelectAll}
                  className="w-4 h-4 text-primary rounded-lg border-slate-300 focus:ring-primary/20"
                />
              </th>
              <th className="p-4 border-r w-12 text-center">STT</th>
              <th className="p-4 border-r w-72">{module === "work" ? "Mã Công Tác" : "Mã Vật Liệu"}</th>
              {module === "material" && <th className="p-4 border-r w-56">Tên Vật Liệu (Tùy chỉnh)</th>}
              {module === "work" && (
                <>
                  <th className="p-4 border-r w-56">Mã Phân Khu</th>
                  <th className="p-4 border-r w-56">Phân Khu Phụ</th>
                </>
              )}
              <th className="p-4 border-r w-32">Số Hiệu HS</th>
              <th className="p-4 border-r w-24">Giờ BĐ</th>
              <th className="p-4 border-r w-24">Giờ KT</th>
              <th className="p-4 border-r w-32">Ngày NT</th>
              {module === "work" && <th className="p-4 border-r w-32">Bản Vẽ Đính Kèm</th>}
              <th className="p-4 border-r w-24 text-center">
                <div className="flex flex-col items-center gap-1">
                  <BarChart3 size={14} className="text-slate-400" />
                  <span className="text-[8px]">Khối lượng</span>
                </div>
              </th>
              <th className="p-4 border-r w-32">Trạng Thái</th>
              <th className="p-4 w-12 text-center">Xóa</th>
            </tr>
          </thead>
          {Object.entries(groupedData).map(([groupKey, groupRows]) => {
            const isExpanded = expandedGroups[groupKey] !== false;
            
            return (
              <tbody key={groupKey} className="divide-y">
                {groupBy !== "none" && (
                  <tr 
                    className="bg-slate-50/80 cursor-pointer hover:bg-slate-100 transition-colors" 
                    onClick={() => toggleGroup(groupKey)}
                  >
                    <td colSpan={module === "work" ? 14 : 12} className="p-4 border font-bold text-slate-700">
                      <div className="flex items-center gap-3">
                        <div className={cn("transition-transform duration-200", !isExpanded && "-rotate-90")}>
                          <ChevronDown size={18} className="text-primary" />
                        </div>
                        <span className="text-xs uppercase tracking-widest text-slate-400">
                          {groupBy === "itemCode" ? "Hệ:" : "Phân khu:"}
                        </span>
                        <span className="text-primary">{groupKey}</span>
                        <span className="text-[10px] font-bold text-primary px-2.5 py-1 rounded-full uppercase tracking-tighter" style={{ background: 'var(--theme-gradient)', opacity: 0.1 }}>
                          {groupRows.length} hồ sơ
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
                
                {isExpanded && groupRows.map((row, idx) => (
                  <React.Fragment key={row.id || `row-${groupKey}-${idx}`}>
                    <tr 
                      className={cn("hover:bg-primary/[0.02] transition-colors group", expandedQuantityRows[row.id!] && "bg-primary/[0.05]")}
                    >
                      <td className="p-2 border-r text-center">
                        <input 
                          type="checkbox" 
                          checked={selectedRows.includes(row.id!)}
                          onChange={(e) => { e.stopPropagation(); toggleSelectRow(row.id!); }}
                          className="w-4 h-4 text-primary rounded-lg border-slate-300 focus:ring-primary/20"
                        />
                      </td>
                      <td className="p-2 border-r text-center font-mono text-slate-300 text-xs">{idx + 1}</td>
                      <td className="p-2 border-r">
                        <CellSelect 
                          className="w-full"
                          value={row.itemCode}
                          options={itemOptions}
                          onChange={val => onUpdateRow(row.id!, { itemCode: val })}
                        />
                      </td>
                      {module === "material" && (
                        <td className="p-2 border-r">
                          <CellInput 
                            className="w-full"
                            placeholder="Nhập tên vật liệu..."
                            value={row.customMaterialName || ""}
                            onChange={val => onUpdateRow(row.id!, { customMaterialName: val })}
                          />
                        </td>
                      )}
                      {module === "work" && (
                        <>
                          <td className="p-2 border-r">
                            <CellSelect 
                              className="w-full"
                              value={row.zoneCode}
                              options={zoneOptions}
                              onChange={val => onUpdateRow(row.id!, { zoneCode: val })}
                            />
                          </td>
                          <td className="p-2 border-r">
                            <CellInput 
                              className="w-full"
                              placeholder="Vd: Zone 1..."
                              value={row.subZone || ""}
                              onChange={val => onUpdateRow(row.id!, { subZone: val })}
                            />
                          </td>
                        </>
                      )}
                      <td className="p-2 border-r">
                        <CellInput 
                          className="w-full"
                          value={row.docNumber}
                          onChange={val => onUpdateRow(row.id!, { docNumber: val })}
                        />
                      </td>
                      <td className="p-2 border-r">
                        <CellInput 
                          type="time"
                          className="w-full"
                          value={row.inspectionTime || ""}
                          onChange={val => onUpdateRow(row.id!, { inspectionTime: val })}
                        />
                      </td>
                      <td className="p-2 border-r">
                        <CellInput 
                          type="time"
                          className="w-full"
                          value={row.endTime || ""}
                          onChange={val => onUpdateRow(row.id!, { endTime: val })}
                        />
                      </td>
                      <td className="p-2 border-r">
                        <CellInput 
                          type="date"
                          className="w-full"
                          value={row.inspectionDate}
                          onChange={val => onUpdateRow(row.id!, { inspectionDate: val })}
                        />
                      </td>
                      {module === "work" && (
                        <td className="p-2 border-r">
                          <CellInput 
                            className="w-full"
                            value={row.drawingCode || ""}
                            onChange={val => onUpdateRow(row.id!, { drawingCode: val })}
                          />
                        </td>
                      )}
                      <td className="p-2 border-r text-center">
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleQuantity(row.id!); }}
                          className={cn(
                            "p-2 rounded-xl transition-all flex items-center justify-center mx-auto group/qty",
                            row.quantityDetails?.length 
                              ? "text-primary bg-primary/5 hover:bg-primary/10" 
                              : "text-slate-300 hover:text-slate-400 hover:bg-slate-50"
                          )}
                        >
                          <div className="relative">
                            <BarChart3 size={18} />
                            {row.quantityDetails && row.quantityDetails.length > 0 && (
                              <span className="absolute -top-2 -right-2 bg-primary text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shadow-sm">
                                {row.quantityDetails.length}
                              </span>
                            )}
                          </div>
                        </button>
                      </td>
                      <td className="p-2 border-r">
                        <select 
                          className={cn(
                            "w-full bg-transparent outline-none p-2 font-bold text-[10px] rounded-xl uppercase tracking-wider transition-all",
                            row.status === "Đã duyệt" && "text-emerald-600 bg-emerald-50",
                            row.status === "Chờ duyệt" && "text-amber-600 bg-amber-50",
                            row.status === "Từ chối" && "text-red-600 bg-red-50",
                            row.status === "Nháp" && "text-slate-400 bg-slate-50"
                          )}
                          value={row.status}
                          onChange={e => { e.stopPropagation(); onUpdateRow(row.id!, { status: e.target.value as any }); }}
                        >
                          <option value="Nháp">Nháp</option>
                          <option value="Chờ duyệt">Chờ duyệt</option>
                          <option value="Đã duyệt">Đã duyệt</option>
                          <option value="Từ chối">Từ chối</option>
                        </select>
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex items-center justify-center gap-2 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={(e) => { e.stopPropagation(); onPreviewForm(row.id!, module === "material" ? "ntvl" : "docs"); }}
                            className="text-blue-400 hover:text-blue-600 transition-all active:scale-90 p-1"
                            title="Xem trước hồ sơ"
                          >
                            <Eye size={18} />
                          </button>
                          <button 
                            onClick={(e) => { e.stopPropagation(); onDeleteRow(row.id!); }}
                            className="text-slate-300 hover:text-red-500 transition-all active:scale-90 p-1 opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedQuantityRows[row.id!] && (
                      <tr>
                        <td colSpan={module === "work" ? 14 : 12} className="p-4 bg-slate-50 border-b">
                          <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
                            <QuantityTable 
                              items={row.quantityDetails || []} 
                              onChange={(items) => onUpdateRow(row.id!, { quantityDetails: items })}
                            />
                            <div className="flex justify-end mt-4 gap-3">
                              <button 
                                onClick={() => onPreviewForm(row.id!, "ntvl")}
                                className="flex items-center gap-2 px-6 py-2.5 bg-blue-500 text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-blue-600 transition-all active:scale-95 shadow-xl shadow-blue-500/20"
                              >
                                <Eye size={16} /> Xem Trước
                              </button>
                              <button 
                                onClick={() => onPrintNTVL(row.id!)}
                                className="flex items-center gap-2 px-6 py-2.5 bg-accent text-white rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-accent-dark transition-all active:scale-95 shadow-xl shadow-accent/20"
                              >
                                <Printer size={16} /> Xuất Hồ Sơ NTVL
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            );
          })}
          {data.length === 0 && (
            <tbody>
              <tr>
                <td colSpan={module === "work" ? 12 : 11} className="p-20 text-center">
                  <div className="flex flex-col items-center gap-4 text-slate-300">
                    <TableIcon size={64} className="opacity-20" />
                    <p className="text-sm font-medium italic">Chưa có dữ liệu. Nhấn "Thêm Dòng" để bắt đầu.</p>
                  </div>
                </td>
              </tr>
            </tbody>
          )}
        </table>
      </div>
    </div>
  );
};

const ChecklistEditor = ({ 
  item, 
  checklist, 
  onSave, 
  onClose 
}: { 
  item: Mapping, 
  checklist: ChecklistContent | null, 
  onSave: (checklist: ChecklistContent) => void, 
  onClose: () => void 
}) => {
  const [content, setContent] = useState<ChecklistContent>(checklist || { itemCode: item.code, contents: [] });

  const handleAddField = () => {
    setContent({
      ...content,
      contents: [...content.contents, { task: "", basis: "", method: "" }]
    });
  };

  const handleUpdateField = (index: number, field: keyof ChecklistItem, value: string) => {
    const newContents = [...content.contents];
    newContents[index] = { ...newContents[index], [field]: value };
    setContent({ ...content, contents: newContents });
  };

  const handleRemoveField = (index: number) => {
    const newContents = content.contents.filter((_, i) => i !== index);
    setContent({ ...content, contents: newContents });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-[60] p-4 animate-in fade-in duration-300">
      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300 border border-slate-200">
        <div className="p-4 sm:p-8 border-b flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="p-2 sm:p-3 text-primary rounded-2xl shrink-0" style={{ background: 'var(--theme-gradient)' }}>
              <ClipboardCheck size={24} className="text-white sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-xl font-bold text-slate-800 uppercase tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">Nội Dung Kiểm Tra (Checklist)</h2>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium mt-1 truncate">
                Hạng mục: <span className="font-bold text-primary">{item.name}</span> <span className="mx-1">•</span> Mã: <span className="font-bold text-slate-600">{item.code}</span>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-full transition-all active:scale-90"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          <div className="rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase text-slate-400 tracking-widest border-b">
                  <th className="p-4 border-r text-center w-16">STT</th>
                  <th className="p-4 border-r text-left">Nội dung kiểm tra</th>
                  <th className="p-4 border-r text-left w-1/4">Căn cứ kiểm tra</th>
                  <th className="p-4 border-r text-left">Phương pháp kiểm tra</th>
                  <th className="p-4 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {content.contents.map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                    <td className="p-4 border-r text-center font-bold text-slate-300">{i + 1}</td>
                    <td className="p-4 border-r">
                      <textarea 
                        className="w-full p-2 text-sm bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none min-h-[80px]"
                        value={c.task}
                        onChange={e => handleUpdateField(i, "task", e.target.value)}
                        placeholder="Nhập nội dung kiểm tra..."
                      />
                    </td>
                    {i === 0 && (
                      <td className="p-4 border-r align-top bg-slate-50/30" rowSpan={content.contents.length}>
                        <div className="text-[10px] text-slate-500 font-medium space-y-2 leading-relaxed">
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Hồ sơ thiết kế bản vẽ thi công.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Chỉ dẫn kỹ thuật.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Hồ sơ nghiệm thu vật liệu đầu vào.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Bản vẽ shop được duyệt.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Biện pháp thi công.</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-1 h-1 rounded-full mt-1.5 shrink-0" style={{ background: 'var(--theme-gradient)' }} />
                            <span>Hợp đồng.</span>
                          </div>
                        </div>
                      </td>
                    )}
                    <td className="p-4 border-r">
                      <textarea 
                        className="w-full p-2 text-sm bg-white border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none min-h-[80px]"
                        value={c.method}
                        onChange={e => handleUpdateField(i, "method", e.target.value)}
                        placeholder="Nhập phương pháp kiểm tra..."
                      />
                    </td>
                    <td className="p-4 text-center">
                      <button 
                        onClick={() => handleRemoveField(i)} 
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all active:scale-90"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
                {content.contents.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-slate-300 italic text-sm">
                      Chưa có nội dung kiểm tra nào. Nhấn nút bên dưới để thêm.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <button 
            onClick={handleAddField}
            className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 hover:border-[var(--theme-color)] hover:text-primary hover:bg-[var(--theme-color)]/5 transition-all flex items-center justify-center gap-2 font-bold uppercase text-xs tracking-widest"
          >
            <Plus size={20} /> Thêm dòng kiểm tra mới
          </button>
        </div>

        <div className="p-8 border-t bg-slate-50/50 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-8 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-white hover:border-slate-300 transition-all active:scale-95 uppercase text-xs tracking-widest"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={() => onSave(content)}
            className="px-10 py-3 rounded-2xl text-white font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all active:scale-95 uppercase text-xs tracking-widest"
            style={{ background: 'var(--theme-gradient)' }}
          >
            Lưu thay đổi
          </button>
        </div>
      </div>
    </div>
  );
};

const ItemLibraryModal = ({ onClose, onSelect }: { onClose: () => void, onSelect: (mapping: Mapping, checklist?: ChecklistContent) => void }) => {
  const [items, setItems] = useState<{ mapping: Mapping, checklist?: ChecklistContent, projectName?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchLibrary = async () => {
      if (!auth.currentUser) return;
      setLoading(true);
      try {
        // Query all mappings of type 'item' across all projects for this user
        const q = query(
          collectionGroup(db, "mappings"), 
          where("ownerId", "==", auth.currentUser.uid),
          where("type", "==", "item")
        );
        const snap = await getDocs(q);
        
        const libraryItems: any[] = [];
        const projectCache: Record<string, string> = {};
        
        for (const mappingDoc of snap.docs) {
          const mapping = { id: mappingDoc.id, ...mappingDoc.data() } as Mapping;
          
          // Try to get the project name from the path
          const pathParts = mappingDoc.ref.path.split('/');
          const projectId = pathParts[1];
          let projectName = "Dự án khác";
          
          if (projectId) {
            if (projectCache[projectId]) {
              projectName = projectCache[projectId];
            } else {
              const projSnap = await getDoc(doc(db, "projects", projectId));
              if (projSnap.exists()) {
                projectName = projSnap.data().name;
                projectCache[projectId] = projectName;
              }
            }
          }

          // Fetch associated checklist if it exists
          // Path: projects/{projectId}/packages/{packageId}/items/{itemId}/checklists/{sanitizeId(mapping.code)}
          const itemBasePath = pathParts.slice(0, 6).join('/');
          const checklistId = sanitizeId(mapping.code);
          const checklistSnap = await getDoc(doc(db, `${itemBasePath}/checklists`, checklistId));
          
          libraryItems.push({
            mapping,
            checklist: checklistSnap.exists() ? checklistSnap.data() as ChecklistContent : undefined,
            projectName
          });
        }
        
        setItems(libraryItems);
      } catch (err) {
        console.error("Failed to fetch library", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLibrary();
  }, []);

  const filteredItems = items.filter(item => 
    item.mapping.name.toLowerCase().includes(search.toLowerCase()) || 
    item.mapping.code.toLowerCase().includes(search.toLowerCase()) ||
    item.projectName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-4xl max-h-[85vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border border-slate-100"
      >
        <div className="p-4 sm:p-8 border-b bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="p-2 sm:p-3 bg-amber-100 text-amber-600 rounded-2xl shrink-0">
              <Library size={24} className="sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-xl font-bold text-slate-800 uppercase tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">Thư viện hạng mục cá nhân</h3>
              <p className="text-[10px] sm:text-xs text-slate-400 font-medium truncate">Kế thừa các hạng mục và checklist từ các dự án trước đó</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-xl transition-colors">
            <X size={24} className="text-slate-400" />
          </button>
        </div>

        <div className="p-6 border-b">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Tìm kiếm theo mã, tên hạng mục hoặc tên dự án..."
              className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 font-medium transition-all"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center space-y-4">
              <Loader2 className="animate-spin text-amber-500" size={48} />
              <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">Đang tải thư viện...</p>
            </div>
          ) : filteredItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredItems.map((item, idx) => (
                <div 
                  key={`${item.mapping.id}-${idx}`}
                  className="group p-5 bg-white border border-slate-100 rounded-3xl hover:border-amber-500 hover:shadow-xl hover:shadow-amber-100 transition-all cursor-pointer relative overflow-hidden"
                  onClick={() => onSelect(item.mapping, item.checklist)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black tracking-widest uppercase">
                      {item.mapping.code}
                    </div>
                    {item.checklist && (
                      <div className="flex items-center gap-1 text-emerald-500 text-[10px] font-bold uppercase tracking-widest">
                        <CheckCircle size={12} /> Có Checklist
                      </div>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-800 mb-1 group-hover:text-amber-600 transition-colors">{item.mapping.name}</h4>
                  <div className="flex items-center gap-2 text-slate-400">
                    <Briefcase size={12} />
                    <span className="text-[10px] font-medium uppercase tracking-wider truncate">{item.projectName}</span>
                  </div>
                  
                  <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="p-2 bg-amber-500 text-white rounded-xl shadow-lg shadow-amber-200">
                      <Plus size={16} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-6 bg-slate-50 rounded-full text-slate-200">
                <History size={64} />
              </div>
              <div>
                <p className="font-bold text-slate-400 uppercase text-xs tracking-widest">Không tìm thấy hạng mục nào</p>
                <p className="text-sm text-slate-300">Hãy tạo thêm các hạng mục ở các dự án khác để làm giàu thư viện của bạn.</p>
              </div>
            </div>
          )}
        </div>

        <div className="p-6 bg-slate-50 border-t flex justify-end">
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl font-bold hover:bg-slate-100 transition-all uppercase text-xs tracking-widest"
          >
            Đóng
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const MappingTable = ({ 
  mappings, 
  checklists,
  onAddMapping, 
  onUpdateMapping, 
  onDeleteMapping,
  onUpdateChecklist,
  onGenerateAllChecklists,
  onImportTemplate,
  onAIGenerateItems,
  onImportFromLibrary,
  isGeneratingAll,
  isGeneratingItems
}: { 
  mappings: Mapping[], 
  checklists: Record<string, ChecklistContent>,
  onAddMapping: (type: "item" | "zone") => void,
  onUpdateMapping: (id: string, updates: Partial<Mapping>) => void,
  onDeleteMapping: (id: string) => void,
  onUpdateChecklist: (checklist: ChecklistContent) => void,
  onGenerateAllChecklists: () => void,
  onImportTemplate: (templateKey: any) => void,
  onAIGenerateItems: (description: string) => void,
  onImportFromLibrary: (mapping: Mapping, checklist?: ChecklistContent) => void,
  isGeneratingAll?: boolean,
  isGeneratingItems?: boolean
}) => {
  const [editingChecklistItem, setEditingChecklistItem] = useState<Mapping | null>(null);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showAIPrompt, setShowAIPrompt] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [aiDescription, setAiDescription] = useState("");
  
  // Sorting state
  const [sortConfig, setSortConfig] = useState<{ key: keyof Mapping | null, direction: 'asc' | 'desc' }>({ key: null, direction: 'asc' });

  const handleSort = (key: keyof Mapping) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortData = (data: Mapping[]) => {
    if (!sortConfig.key) return data;
    return [...data].sort((a, b) => {
      const aVal = (a[sortConfig.key!] || "").toString().toLowerCase();
      const bVal = (b[sortConfig.key!] || "").toString().toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const items = mappings.filter(m => m.type === "item" && (m.module === "work" || !m.module));
  const zones = mappings.filter(m => m.type === "zone" && (m.module === "work" || !m.module));
  
  const sortedItems = sortData(items);
  const sortedZones = sortData(zones);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white p-4 sm:p-6 rounded-3xl shadow-sm border border-slate-100">
        <div className="w-full xl:w-auto">
          <h2 className="text-base sm:text-xl font-bold text-slate-800 uppercase tracking-tight whitespace-nowrap overflow-hidden text-ellipsis">Chi Tiết Hạng Mục & Phân Khu</h2>
          <p className="text-[10px] sm:text-xs text-slate-400 font-medium mt-1">Quản lý danh mục hạng mục nghiệm thu và thông tin phân khu</p>
        </div>
        <div className="flex gap-2 sm:gap-3 overflow-x-auto w-full xl:w-auto pb-2 xl:pb-0 hide-scrollbar">
          <div className="relative">
            <button 
              onClick={() => setShowAIPrompt(true)}
              disabled={isGeneratingItems}
              className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-indigo-700 flex items-center gap-2 shadow-lg shadow-indigo-200 transition-all active:scale-95 uppercase text-xs tracking-wider"
            >
              {isGeneratingItems ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
              {isGeneratingItems ? "Đang tạo..." : "AI Tạo Danh Mục"}
            </button>
            
            <AnimatePresence>
              {showAIPrompt && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setShowAIPrompt(false)}
                    className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
                  />
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl overflow-hidden border border-white/20"
                  >
                    <div className="p-8">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600">
                          <Sparkles size={24} />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">AI Tạo Danh Mục</h3>
                          <p className="text-xs text-slate-400 font-medium">Mô tả dự án để AI gợi ý danh mục hạng mục phù hợp</p>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Mô tả dự án cơ điện</label>
                          <textarea 
                            autoFocus
                            className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all h-32 resize-none"
                            placeholder="VD: Dự án nhà máy dược phẩm tiêu chuẩn GMP, hoặc Tòa nhà văn phòng 20 tầng..."
                            value={aiDescription}
                            onChange={e => setAiDescription(e.target.value)}
                          />
                        </div>

                        <div className="flex gap-3 pt-2">
                          <button 
                            onClick={() => setShowAIPrompt(false)}
                            className="flex-1 py-4 rounded-2xl text-slate-500 font-bold text-xs uppercase tracking-widest hover:bg-slate-50 transition-colors"
                          >
                            Hủy
                          </button>
                          <button 
                            onClick={() => {
                              if (aiDescription.trim()) {
                                onAIGenerateItems(aiDescription);
                                setShowAIPrompt(false);
                              }
                            }}
                            disabled={!aiDescription.trim()}
                            className="flex-1 bg-indigo-600 text-white py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 disabled:opacity-50 disabled:shadow-none active:scale-95"
                          >
                            Bắt đầu tạo
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
          <div className="relative">
            <button 
              onClick={() => setShowTemplateMenu(!showTemplateMenu)}
              className="bg-indigo-50 text-indigo-600 px-6 py-3 rounded-2xl font-bold hover:bg-indigo-100 flex items-center gap-2 shadow-sm transition-all active:scale-95 uppercase text-xs tracking-wider"
            >
              <Layout size={18} />
              Mẫu dự án
            </button>
            {showTemplateMenu && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-100 z-50 p-2 animate-in zoom-in-95 duration-200">
                <div className="p-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b mb-1">Chọn loại dự án cơ điện</div>
                {Object.entries(PROJECT_TEMPLATES).map(([key, template]) => (
                  <button
                    key={key}
                    onClick={() => {
                      if (confirm(`Bạn có muốn tự động thêm danh mục cho "${template.name}"?`)) {
                        onImportTemplate(key);
                        setShowTemplateMenu(false);
                      }
                    }}
                    className="w-full text-left px-4 py-3 rounded-xl hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors flex items-center justify-between group"
                  >
                    {template.name}
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-primary transition-colors" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button 
            onClick={() => setShowLibrary(true)}
            className="bg-amber-50 text-amber-600 px-6 py-3 rounded-2xl font-bold hover:bg-amber-100 flex items-center gap-2 shadow-sm transition-all active:scale-95 uppercase text-xs tracking-wider"
          >
            <Library size={18} />
            Thư viện cá nhân
          </button>

          <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-100">
            <button
              onClick={() => {
                console.log("[UI] 'Tự động tạo tất cả Checklist' button clicked");
                onGenerateAllChecklists();
              }}
              disabled={isGeneratingAll}
              className={cn(
                "text-white px-6 py-3 rounded-xl font-bold hover:opacity-90 flex items-center gap-2 shadow-lg shadow-primary/20 transition-all active:scale-95 uppercase text-xs tracking-wider",
                isGeneratingAll && "opacity-50 cursor-not-allowed"
              )}
              style={{ background: 'var(--theme-gradient)' }}
            >
              {isGeneratingAll ? <Loader2 className="animate-spin" size={18} /> : <Zap size={18} />}
              {isGeneratingAll ? "Đang tạo..." : "Tạo tất cả Checklist"}
            </button>
          </div>
        </div>
      </div>

      {/* Item Library Modal */}
      {showLibrary && (
        <ItemLibraryModal 
          onClose={() => setShowLibrary(false)}
          onSelect={(mapping, checklist) => {
            onImportFromLibrary(mapping, checklist);
            setShowLibrary(false);
          }}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Item Mappings */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-5 border-b flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 text-primary rounded-xl" style={{ background: 'var(--theme-gradient)' }}>
                <Database size={18} className="text-white" />
              </div>
              <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest">Hạng Mục Nghiệm Thu</h3>
            </div>
            <button 
              onClick={() => onAddMapping("item")}
              className="bg-white border border-slate-200 text-primary px-3 py-1.5 rounded-xl hover:text-white transition-all flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest shadow-sm hover:bg-[var(--theme-color)]"
            >
              <Plus size={14} /> Thêm
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/50 text-[10px] font-bold uppercase text-slate-400 tracking-widest border-b">
                <tr>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('code')}>
                    <div className="flex items-center justify-between">
                      Mã
                      {sortConfig.key === 'code' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('name')}>
                    <div className="flex items-center justify-between">
                      Tên Hạng Mục
                      {sortConfig.key === 'name' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('standard')}>
                    <div className="flex items-center justify-between">
                      Tiêu Chuẩn
                      {sortConfig.key === 'standard' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r w-24 text-center">Checklist</th>
                  <th className="p-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sortedItems.map((m, idx) => (
                  <tr key={m.id || `item-${idx}`} className="hover:bg-primary/[0.02] transition-colors group cursor-pointer" onClick={() => setEditingChecklistItem(m)}>
                    <td className="p-2 border-r w-24 whitespace-normal break-words" onClick={e => e.stopPropagation()}>
                      <CellInput 
                        className="w-full font-bold text-primary"
                        value={m.code}
                        onChange={val => onUpdateMapping(m.id!, { code: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words" onClick={e => e.stopPropagation()}>
                      <CellInput 
                        className="w-full"
                        value={m.name}
                        onChange={val => onUpdateMapping(m.id!, { name: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words" onClick={e => e.stopPropagation()}>
                      <CellInput 
                        className="w-full"
                        value={m.standard || ""}
                        onChange={val => onUpdateMapping(m.id!, { standard: val })}
                      />
                    </td>
                    <td className="p-2 border-r text-center">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingChecklistItem(m);
                        }}
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm",
                          checklists[sanitizeId(m.code)] 
                            ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" 
                            : "bg-slate-50 text-slate-400 hover:bg-slate-100"
                        )}
                      >
                        {checklists[sanitizeId(m.code)] ? "Xem/Sửa" : "Chưa có"}
                      </button>
                    </td>
                    <td className="p-2 text-center" onClick={e => e.stopPropagation()}>
                      <button onClick={() => onDeleteMapping(m.id!)} className="text-slate-300 hover:text-red-500 transition-all active:scale-90 opacity-0 group-hover:opacity-100">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-10 text-center text-slate-300 italic text-xs">
                      Chưa có hạng mục nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Zone Mappings */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden flex flex-col">
          <div className="p-5 border-b flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 text-primary rounded-xl" style={{ background: 'var(--theme-gradient)' }}>
                <LayoutDashboard size={18} className="text-white" />
              </div>
              <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest">Phân Khu Nghiệm Thu</h3>
            </div>
            <button 
              onClick={() => onAddMapping("zone")}
              className="bg-white border border-slate-200 text-primary px-3 py-1.5 rounded-xl hover:text-white transition-all flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest shadow-sm hover:bg-[var(--theme-color)]"
            >
              <Plus size={14} /> Thêm
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/50 text-[10px] font-bold uppercase text-slate-400 tracking-widest border-b">
                <tr>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('code')}>
                    <div className="flex items-center justify-between">
                      Mã
                      {sortConfig.key === 'code' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('name')}>
                    <div className="flex items-center justify-between">
                      Tên Phân Khu
                      {sortConfig.key === 'name' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('clientSigner')}>
                    <div className="flex items-center justify-between">
                      Người ký BQLDA
                      {sortConfig.key === 'clientSigner' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('tvgsSigner')}>
                    <div className="flex items-center justify-between">
                      Người ký TVGS
                      {sortConfig.key === 'tvgsSigner' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 border-r cursor-pointer hover:bg-slate-100 transition-colors group" onClick={() => handleSort('contractorSigner')}>
                    <div className="flex items-center justify-between">
                      Người ký Nhà Thầu
                      {sortConfig.key === 'contractorSigner' ? (
                        sortConfig.direction === 'asc' ? <ChevronUp size={12} className="text-primary" /> : <ChevronDown size={12} className="text-primary" />
                      ) : (
                        <ArrowUpDown size={12} className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                      )}
                    </div>
                  </th>
                  <th className="p-4 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sortedZones.map((m, idx) => (
                  <tr key={m.id || `zone-${idx}`} className="hover:bg-primary/[0.02] transition-colors group">
                    <td className="p-2 border-r w-24 whitespace-normal break-words">
                      <CellInput 
                        className="w-full font-bold text-primary"
                        value={m.code}
                        onChange={val => onUpdateMapping(m.id!, { code: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words">
                      <CellInput 
                        className="w-full"
                        value={m.name}
                        onChange={val => onUpdateMapping(m.id!, { name: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words">
                      <CellInput 
                        className="w-full"
                        value={m.clientSigner || ""}
                        onChange={val => onUpdateMapping(m.id!, { clientSigner: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words">
                      <CellInput 
                        className="w-full"
                        value={m.tvgsSigner || ""}
                        onChange={val => onUpdateMapping(m.id!, { tvgsSigner: val })}
                      />
                    </td>
                    <td className="p-2 border-r whitespace-normal break-words">
                      <CellInput 
                        className="w-full"
                        value={m.contractorSigner || ""}
                        onChange={val => onUpdateMapping(m.id!, { contractorSigner: val })}
                      />
                    </td>
                    <td className="p-2 text-center">
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={async () => {
                            if (confirm("Bạn có muốn sao chép thông tin Người ký của phân khu này cho TẤT CẢ các phân khu khác?")) {
                              for (const z of zones) {
                                if (z.id !== m.id) {
                                  await onUpdateMapping(z.id!, { 
                                    clientSigner: m.clientSigner || "", 
                                    tvgsSigner: m.tvgsSigner || "", 
                                    contractorSigner: m.contractorSigner || "" 
                                  });
                                  await new Promise(resolve => setTimeout(resolve, 50));
                                }
                              }
                            }
                          }}
                          className="text-slate-300 hover:text-primary transition-all active:scale-90 opacity-0 group-hover:opacity-100"
                          title="Sao chép cho tất cả"
                        >
                          <Copy size={16} />
                        </button>
                        <button onClick={() => onDeleteMapping(m.id!)} className="text-slate-300 hover:text-red-500 transition-all active:scale-90 opacity-0 group-hover:opacity-100">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {zones.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-slate-300 italic text-xs">
                      Chưa có phân khu nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {editingChecklistItem && (
        <ChecklistEditor 
          item={editingChecklistItem}
          checklist={checklists[sanitizeId(editingChecklistItem.code)] || null}
          onSave={(checklist) => {
            onUpdateChecklist(checklist);
            setEditingChecklistItem(null);
          }}
          onClose={() => setEditingChecklistItem(null)}
        />
      )}
    </div>
  );
};

const CategoryManager = ({ 
  mappings, 
  onAddMapping,
  onUpdateMapping,
  onDeleteMapping
}: { 
  mappings: Mapping[], 
  onAddMapping: (type: "item" | "zone", data?: Partial<Mapping>) => void,
  onUpdateMapping: (id: string, updates: Partial<Mapping>) => void,
  onDeleteMapping: (id: string) => void
}) => {
  const [newCategory, setNewCategory] = useState({ name: "", code: "", clientSigner: "", tvgsSigner: "", contractorSigner: "" });
  const categories = mappings.filter(m => m.type === "item" && m.module === "material");

  const handleAdd = () => {
    if (!newCategory.name || !newCategory.code) return;
    onAddMapping("item", { 
      name: newCategory.name, 
      code: newCategory.code,
      clientSigner: newCategory.clientSigner,
      tvgsSigner: newCategory.tvgsSigner,
      contractorSigner: newCategory.contractorSigner
    });
    setNewCategory({ name: "", code: "", clientSigner: "", tvgsSigner: "", contractorSigner: "" });
  };

  const handleDelete = (id: string) => {
    onDeleteMapping(id);
  };

  return (
    <div className="bg-white p-8 rounded-[2rem] shadow-xl border border-slate-100 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
            <PackageIcon size={24} />
          </div>
          <div>
            <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Danh mục Vật tư</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Quản lý danh sách vật tư và người ký nghiệm thu</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 p-6 bg-slate-50/50 rounded-3xl border border-slate-100 shadow-inner">
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mã vật tư</label>
          <input 
            className="w-full p-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm font-bold text-slate-700 transition-all"
            placeholder="Mã (VD: CAP-01)"
            value={newCategory.code}
            onChange={e => setNewCategory({...newCategory, code: e.target.value})}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên vật tư</label>
          <input 
            className="w-full p-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm font-bold text-slate-700 transition-all"
            placeholder="Tên vật tư"
            value={newCategory.name}
            onChange={e => setNewCategory({...newCategory, name: e.target.value})}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Người ký BQLDA</label>
          <input 
            className="w-full p-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm font-bold text-slate-700 transition-all"
            placeholder="Họ và tên"
            value={newCategory.clientSigner}
            onChange={e => setNewCategory({...newCategory, clientSigner: e.target.value})}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Người ký TVGS</label>
          <input 
            className="w-full p-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm font-bold text-slate-700 transition-all"
            placeholder="Họ và tên"
            value={newCategory.tvgsSigner}
            onChange={e => setNewCategory({...newCategory, tvgsSigner: e.target.value})}
          />
        </div>
        <div className="flex items-end gap-2">
          <div className="space-y-1.5 flex-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Người ký Nhà thầu</label>
            <input 
              className="w-full p-3 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 text-sm font-bold text-slate-700 transition-all"
              placeholder="Họ và tên"
              value={newCategory.contractorSigner}
              onChange={e => setNewCategory({...newCategory, contractorSigner: e.target.value})}
            />
          </div>
          <button 
            onClick={handleAdd} 
            className="bg-amber-600 text-white p-3.5 rounded-2xl hover:bg-amber-700 transition-all active:scale-95 shadow-lg shadow-amber-100"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50/50 text-[10px] font-bold uppercase text-slate-400 tracking-widest border-b">
            <tr>
              <th className="p-4 border-r w-32">Mã</th>
              <th className="p-4 border-r">Tên Vật Tư</th>
              <th className="p-4 border-r">Người ký BQLDA</th>
              <th className="p-4 border-r">Người ký TVGS</th>
              <th className="p-4 border-r">Người ký Nhà thầu</th>
              <th className="p-4 w-10"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {categories.map((cat, idx) => (
              <tr key={cat.id || `cat-${idx}`} className="hover:bg-amber-50/30 transition-colors group">
                <td className="p-2 border-r">
                  <CellInput 
                    className="w-full font-bold text-amber-600"
                    value={cat.code}
                    onChange={val => cat.id && onUpdateMapping(cat.id, { code: val })}
                  />
                </td>
                <td className="p-2 border-r">
                  <CellInput 
                    className="w-full"
                    value={cat.name}
                    onChange={val => cat.id && onUpdateMapping(cat.id, { name: val })}
                  />
                </td>
                <td className="p-2 border-r">
                  <CellInput 
                    className="w-full"
                    value={cat.clientSigner || ""}
                    onChange={val => cat.id && onUpdateMapping(cat.id, { clientSigner: val })}
                  />
                </td>
                <td className="p-2 border-r">
                  <CellInput 
                    className="w-full"
                    value={cat.tvgsSigner || ""}
                    onChange={val => cat.id && onUpdateMapping(cat.id, { tvgsSigner: val })}
                  />
                </td>
                <td className="p-2 border-r">
                  <CellInput 
                    className="w-full"
                    value={cat.contractorSigner || ""}
                    onChange={val => cat.id && onUpdateMapping(cat.id, { contractorSigner: val })}
                  />
                </td>
                <td className="p-2 text-center">
                  <button 
                    onClick={() => cat.id && handleDelete(cat.id)} 
                    className="text-slate-300 hover:text-red-500 transition-all active:scale-90 opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr>
                <td colSpan={6} className="p-10 text-center text-slate-300 italic text-xs">
                  Chưa có vật tư nào trong danh mục.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Sidebar = ({ 
  projects, 
  packages, 
  constructionItems, 
  selectedProjectId, 
  selectedPackageId, 
  selectedItemId,
  onSelectProject,
  onSelectPackage,
  onSelectItem,
  onCreateProject,
  onCreatePackage,
  onCreateItem,
  isCollapsed,
  onToggleCollapse
}: { 
  projects: Project[], 
  packages: Package[], 
  constructionItems: ConstructionItem[],
  selectedProjectId: string | null,
  selectedPackageId: string | null,
  selectedItemId: string | null,
  onSelectProject: (id: string) => void,
  onSelectPackage: (id: string) => void,
  onSelectItem: (id: string) => void,
  onCreateProject: (name: string) => void,
  onCreatePackage: (projectId: string, name: string) => void,
  onCreateItem: (packageId: string, name: string) => void,
  isCollapsed: boolean,
  onToggleCollapse: () => void
}) => {
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [isHovered, setIsHovered] = useState(false);

  return (
    <aside 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "bg-white border-r border-slate-100 flex flex-col h-full shadow-2xl z-20 transition-all duration-300 relative",
        isCollapsed ? "w-0 overflow-hidden border-none" : "w-80"
      )}
    >
      {/* Toggle Button - Floating when collapsed or visible on hover when expanded */}
      <button 
        onClick={onToggleCollapse}
        className={cn(
          "fixed top-1/2 -translate-y-1/2 z-[60] p-2 text-white rounded-r-xl shadow-xl transition-all duration-300 hover:opacity-90",
          isCollapsed ? "left-0" : (isHovered ? "left-80" : "left-80 opacity-0 pointer-events-none")
        )}
        style={{ background: 'var(--theme-gradient)' }}
      >
        {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
      </button>

      <div className="p-6 border-b border-slate-100 flex justify-between items-center text-white shadow-lg shrink-0" style={{ background: 'var(--theme-gradient)' }}>
        <h2 className="font-bold flex items-center gap-3 tracking-tight uppercase text-sm truncate">
          <Briefcase size={20} className="shrink-0" /> DỰ ÁN CỦA TÔI
        </h2>
        <button 
          onClick={() => { setNewName(""); setIsProjectModalOpen(true); }}
          className="p-2 hover:bg-white/20 rounded-xl transition-all shrink-0"
          title="Thêm dự án mới"
        >
          <FolderPlus size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/30">
        {projects.map((project, idx) => (
          <div key={project.id || `proj-${idx}`} className="space-y-1.5">
            <button 
              onClick={() => onSelectProject(project.id!)}
              className={cn(
                "w-full flex items-center justify-between p-3.5 rounded-2xl text-xs font-bold transition-all border",
                selectedProjectId === project.id 
                  ? "bg-white border-primary/20 text-primary shadow-md" 
                  : "bg-transparent border-transparent text-slate-600 hover:bg-white hover:border-slate-200"
              )}
            >
              <div className="flex items-center gap-3 truncate">
                <ChevronRight size={16} className={cn("transition-transform duration-200", selectedProjectId === project.id && "rotate-90 text-primary")} />
                <span className="truncate uppercase tracking-wider">{project.name}</span>
              </div>
            </button>

            {selectedProjectId === project.id && (
              <div className="ml-5 pl-4 border-l-2 border-primary/10 space-y-2 py-2 animate-in fade-in duration-150">
                <div className="flex justify-between items-center pr-2 py-1">
                  <span className="text-[10px] font-black text-black uppercase tracking-widest px-2 py-1 rounded-md bg-slate-200/50">Gói thầu của tôi</span>
                  <button 
                    onClick={() => { setNewName(""); setIsPackageModalOpen(true); }}
                    className="p-1 text-slate-900 rounded-lg transition-all"
                    style={{ background: 'color-mix(in srgb, var(--theme-color), transparent 85%)' }}
                  >
                    <Plus size={16} />
                  </button>
                </div>
                
                {packages.map((pkg, idx) => (
                  <div key={pkg.id || `pkg-${idx}`} className="space-y-1.5">
                    <button 
                      onClick={() => onSelectPackage(pkg.id!)}
                      className={cn(
                        "w-full flex items-center justify-between p-3 rounded-xl text-[11px] font-bold transition-all border",
                        selectedPackageId === pkg.id 
                          ? "border-primary/10 text-slate-900 shadow-sm" 
                          : "bg-transparent border-transparent text-slate-500 hover:bg-white hover:border-slate-100"
                      )}
                      style={selectedPackageId === pkg.id ? { background: 'color-mix(in srgb, var(--theme-color), transparent 90%)' } : {}}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <PackageIcon size={16} className={cn(selectedPackageId === pkg.id ? "text-slate-900" : "text-slate-400")} />
                        <span className="truncate">{pkg.name}</span>
                      </div>
                    </button>

                    {selectedPackageId === pkg.id && (
                      <div className="ml-5 pl-4 border-l-2 border-primary/5 space-y-2 py-2 animate-in fade-in duration-150">
                        <div className="flex justify-between items-center pr-2 py-1">
                          <span className="text-[10px] font-black text-black uppercase tracking-widest px-2 py-1 rounded-md bg-slate-200/50">HẠNG MỤC</span>
                          <button 
                            onClick={() => { setNewName(""); setIsItemModalOpen(true); }}
                            className="p-1 text-slate-900 rounded-lg transition-all"
                            style={{ background: 'color-mix(in srgb, var(--theme-color), transparent 85%)' }}
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                        
                        {constructionItems.map((item, idx) => (
                          <button 
                            key={item.id || `citem-${idx}`}
                            onClick={() => onSelectItem(item.id!)}
                            className={cn(
                              "w-full flex items-center gap-3 p-3 rounded-xl text-[11px] font-bold transition-all border",
                              selectedItemId === item.id 
                                ? "text-white shadow-lg border-primary" 
                                : "bg-transparent border-transparent text-slate-500 hover:bg-white hover:border-slate-100"
                            )}
                            style={selectedItemId === item.id ? { background: 'var(--theme-gradient)' } : {}}
                          >
                            <Layers size={16} className={cn(selectedItemId === item.id ? "text-white" : "text-slate-400")} />
                            <span className="truncate">{item.name}</span>
                          </button>
                        ))}
                        {constructionItems.length === 0 && (
                          <p className="text-[10px] text-slate-300 italic p-2 bg-slate-50 rounded-lg">Chưa có hạng mục</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
                {packages.length === 0 && (
                  <p className="text-[10px] text-slate-300 italic p-2 bg-slate-50 rounded-lg">Chưa có gói thầu</p>
                )}
              </div>
            )}
          </div>
        ))}
        {projects.length === 0 && (
          <div className="p-10 text-center space-y-6">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-300">
              <Database size={40} />
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-400 font-medium italic">Chưa có dự án nào.</p>
              <button 
                onClick={() => { setNewName(""); setIsProjectModalOpen(true); }}
                className="text-primary text-xs font-bold hover:underline uppercase tracking-widest"
              >
                + Tạo dự án đầu tiên
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {isProjectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-8 rounded-[2rem] shadow-2xl w-full max-w-md space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="p-3 text-primary rounded-2xl" style={{ background: 'var(--theme-gradient)' }}>
                <FolderPlus size={24} className="text-white" />
              </div>
              <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Tạo Dự Án Mới</h3>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên dự án</label>
              <input 
                className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-bold text-slate-700 transition-all"
                placeholder="Nhập tên dự án..."
                value={newName}
                onChange={e => setNewName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setIsProjectModalOpen(false)} 
                className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => { onCreateProject(newName); setIsProjectModalOpen(false); }}
                className="px-8 py-3 text-white rounded-2xl font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
                disabled={!newName.trim()}
              >
                Tạo Dự Án
              </button>
            </div>
          </div>
        </div>
      )}

      {isPackageModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-8 rounded-[2rem] shadow-2xl w-full max-w-md space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="p-3 text-primary rounded-2xl" style={{ background: 'var(--theme-gradient)' }}>
                <PackageIcon size={24} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Thêm Gói Thầu</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Dự án: {projects.find(p => p.id === selectedProjectId)?.name}</p>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên gói thầu</label>
              <input 
                className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-bold text-slate-700 transition-all"
                placeholder="Nhập tên gói thầu..."
                value={newName}
                onChange={e => setNewName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setIsPackageModalOpen(false)} 
                className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => { if (selectedProjectId) onCreatePackage(selectedProjectId, newName); setIsPackageModalOpen(false); }}
                className="px-8 py-3 text-white rounded-2xl font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
                disabled={!newName.trim()}
              >
                Thêm Gói Thầu
              </button>
            </div>
          </div>
        </div>
      )}

      {isItemModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-8 rounded-[2rem] shadow-2xl w-full max-w-md space-y-6 animate-in fade-in slide-in-from-right-4 duration-300 border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="p-3 text-primary rounded-2xl" style={{ background: 'var(--theme-gradient)' }}>
                <Layers size={24} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Thêm Hạng Mục</h3>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Gói thầu: {packages.find(p => p.id === selectedPackageId)?.name}</p>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên hạng mục</label>
              <input 
                className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-bold text-slate-700 transition-all"
                placeholder="Nhập tên hạng mục..."
                value={newName}
                onChange={e => setNewName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setIsItemModalOpen(false)} 
                className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => { if (selectedPackageId) onCreateItem(selectedPackageId, newName); setIsItemModalOpen(false); }}
                className="px-8 py-3 text-white rounded-2xl font-bold hover:opacity-90 shadow-lg shadow-primary/20 transition-all uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
                disabled={!newName.trim()}
              >
                Thêm Hạng Mục
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<"dashboard" | "data" | "mapping" | "project" | "materials">("dashboard");
  
  // Hierarchy state
  const [projects, setProjects] = useState<Project[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [constructionItems, setConstructionItems] = useState<ConstructionItem[]>([]);
  const [dataTables, setDataTables] = useState<DataTable[]>([]);
  
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [selectedRowForDetails, setSelectedRowForDetails] = useState<InspectionRow | null>(null);
  const [selectedModule, setSelectedModule] = useState<"work" | "material" | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [projectInfo, setProjectInfo] = useState<ProjectInfo | null>(null);
  const [data, setData] = useState<InspectionRow[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [checklists, setChecklists] = useState<Record<string, ChecklistContent>>({});
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  // Safety timeout for loading
  useEffect(() => {
    const timer = setTimeout(() => {
      if (loading) {
        console.warn("Loading safety timeout reached. Forcing loading to false.");
        setLoading(false);
        setAuthReady(true);
      }
    }, 10000); // 10 seconds
    return () => clearTimeout(timer);
  }, [loading]);
  const [isMigrating, setIsMigrating] = useState(false);
  const isMigratingRef = useRef(false);
  const migrationCheckedRef = useRef(false);
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>({
    logoUrl: "",
    backgroundImageUrl: "",
    backgroundOpacity: 0.1
  });

  const printRef = useRef<HTMLDivElement>(null);
  const [printRange, setPrintRange] = useState<{start: number, end: number} | null>(null);
  const [printType, setPrintType] = useState<"docs" | "list" | "ntvl" | "cover">("docs");
  const [ntvlRowId, setNtvlRowId] = useState<string | null>(null);

  const [isFullViewOpen, setIsFullViewOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewRowId, setPreviewRowId] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<"docs" | "ntvl">("docs");
  const [previewZoom, setPreviewZoom] = useState(1);
  const [isExportListModalOpen, setIsExportListModalOpen] = useState(false);
  const [isPrintRangeModalOpen, setIsPrintRangeModalOpen] = useState(false);
  const [printStartNum, setPrintStartNum] = useState<string>("1");
  const [printEndNum, setPrintEndNum] = useState<string>("");
  const [selectedExportIds, setSelectedExportIds] = useState<string[]>([]);
  const [isExporting, setIsExporting] = useState(false);
  const [isGeneratingAll, setIsGeneratingAll] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<{ id: string, name: string, size: number, status: string }[]>([]);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [isBrandModalOpen, setIsBrandModalOpen] = useState(false);
  const [pendingExtractedData, setPendingExtractedData] = useState<{extracted: any, idx: number}[]>([]);
  const [currentBrandInput, setCurrentBrandInput] = useState("");
  const [currentProcessingIdx, setCurrentProcessingIdx] = useState(0);
  const [autoTickPass, setAutoTickPass] = useState(false);

  const handleToggleAutoTickPass = async (val: boolean) => {
    setAutoTickPass(val);
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !projectInfo) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/projectInfo/main`;
    try {
      await safeWrite(() => updateDoc(doc(db, path), { autoTickPass: val }));
    } catch (err) {
      console.error("Failed to save autoTickPass", err);
    }
  };
  const [checklistColumns, setChecklistColumns] = useState<2 | 3>(3);
  
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [newTableName, setNewTableName] = useState("");
  const [isConfirmDeleteTableModalOpen, setIsConfirmDeleteTableModalOpen] = useState(false);
  const [tableToDeleteId, setTableToDeleteId] = useState<string | null>(null);
  
  const [generateModalOpen, setGenerateModalOpen] = useState(false);
  const [checklistStyle, setChecklistStyle] = useState<"simple" | "professional">("professional");
  const [itemsToGenerate, setItemsToGenerate] = useState<Mapping[]>([]);
  const [generateProgress, setGenerateProgress] = useState<Record<string, "pending" | "loading" | "success" | "error">>({});
  const [showIntro, setShowIntro] = useState(true);

  const handlePrint = async () => {
    console.log("handlePrint started");
    if (!printRef.current) {
      console.error("printRef.current is null");
      return;
    }
    
    setIsExporting(true);
    try {
      console.log("handlePrint: Step 1 - Checking printRef");
      if (!printRef.current) {
        throw new Error("Lỗi hệ thống: Không tìm thấy vùng dữ liệu in (printRef is null).");
      }
      
      const htmlContent = printRef.current.outerHTML;
      console.log("handlePrint: Step 2 - HTML content length:", htmlContent.length);
      
      if (htmlContent.length < 100) {
        throw new Error("Dữ liệu hồ sơ chưa được render kịp. Vui lòng thử lại sau vài giây.");
      }

      let pageCss = "";
      try {
        for (let i = 0; i < document.styleSheets.length; i++) {
          const sheet = document.styleSheets[i];
          try {
            for (let j = 0; j < sheet.cssRules.length; j++) {
              pageCss += sheet.cssRules[j].cssText + "\\n";
            }
          } catch (e) {}
        }
      } catch (e) {}
      
      const fullHtml = `
        <!DOCTYPE html>
        <html lang="vi">
          <head>
            <meta charset="utf-8">
            <title>${printType === "docs" ? "Ho_So_Nghiem_Thu" : printType === "ntvl" ? "Ho_So_NTVL" : "Danh_Muc_Ho_So"}</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <script>
              tailwind.config = {
                theme: {
                  extend: {
                    fontFamily: {
                      serif: ['Tinos', 'serif'],
                      sans: ['Inter', 'sans-serif'],
                    }
                  }
                }
              }
            </script>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Tinos:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet">
            <style>
              ${pageCss}
              @page { 
                size: ${printType === "list" ? "A4 landscape" : "A4"}; 
                margin: 0; 
              }
              * { color: black !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
              body { font-family: "Tinos", serif; background: white; padding: 0; margin: 0; }
              /* Override index.css box-shadow and margin for printer but KEEP padding */
              .print-container { width: 100% !important; margin: 0 !important; box-shadow: none !important; page-break-after: always; }
              .print-container:last-child { page-break-after: auto; }
              table { border-collapse: collapse; width: 100%; ${printType === "list" ? "" : "table-layout: fixed;"} }
              th, td { border: 1px solid black; padding: 4px; word-wrap: break-word; }
              table.border-none, table.border-none th, table.border-none td { border: none !important; }
              .break-after-page { page-break-after: always; }
              .print-landscape { width: 100% !important; }
              
              /* Fallback font-face for Tinos */
              @font-face {
                font-family: 'Tinos';
                font-style: normal;
                font-weight: 400;
                font-display: swap;
                src: url(https://fonts.gstatic.com/s/tinos/v14/pureJ6L839aj0NW9D0Ab.woff2) format('woff2');
              }
            </style>
          </head>
          <body>${htmlContent}</body>
        </html>
      `;

      console.log("handlePrint: Step 3 - Sending request to server...");
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 180000); // 3 minute timeout

      const apiUrl = '/api/export-pdf';
      console.log("handlePrint: Step 3 - Sending request to:", apiUrl);

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/pdf'
        },
        body: JSON.stringify({
          html: fullHtml,
          title: printType === "docs" ? "Ho_So_Nghiem_Thu" : printType === "ntvl" ? "Ho_So_NTVL" : "Danh_Muc_Ho_So"
        }),
        signal: controller.signal
      }).catch(err => {
        clearTimeout(timeoutId);
        console.error("Fetch fatal error:", err);
        if (err.name === 'AbortError') throw new Error("Máy chủ phản hồi quá chậm (Timeout). Vui lòng giảm số lượng hồ sơ in cùng lúc.");
        throw new Error("Lỗi kết nối mạng hoặc máy chủ không phản hồi. Vui lòng thử lại.");
      });

      clearTimeout(timeoutId);
      console.log("handlePrint: Step 4 - Response status:", response.status);
      
      if (!response.ok) {
        let errorMsg = `Server Error (${response.status})`;
        try {
          const errorJson = await response.json();
          errorMsg = errorJson.error || errorMsg;
        } catch (e) {
          const errorText = await response.text();
          errorMsg = errorText || errorMsg;
        }
        throw new Error(errorMsg);
      }

      const contentType = response.headers.get('Content-Type');
      if (!contentType || !contentType.includes('application/pdf')) {
        throw new Error("Máy chủ trả về định dạng không hợp lệ (không phải PDF).");
      }

      console.log("handlePrint: Step 5 - Converting to blob...");
      const blob = await response.blob();
      console.log("Blob size:", blob.size, "bytes");

      if (blob.size < 2000) {
        throw new Error("File PDF tạo ra bị lỗi (dung lượng quá nhỏ). Vui lòng thử lại.");
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `${printType === "docs" ? "Ho_So_Nghiem_Thu" : printType === "ntvl" ? "Ho_So_NTVL" : "Danh_Muc_Ho_So"}.pdf`;
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }, 100);
      
      console.log("handlePrint: Success!");
    } catch (error: any) {
      console.error("CRITICAL ERROR in handlePrint:", error);
      alert("LỖI XUẤT HỒ SƠ:\n" + (error.message || String(error)));
    } finally {
      setPrintRange(null);
      setIsExporting(false);
    }
  };

  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    const userRef = doc(db, "users", user.uid);
    const unsub = onSnapshot(userRef, (snap) => {
      if (snap.exists()) {
        const userData = snap.data();
        const userEmailLower = user.email?.toLowerCase();
        setIsAdmin(userData.role === 'admin' || userEmailLower === "tin.lehoang5912@gmail.com");
      } else {
        const userEmailLower = user.email?.toLowerCase();
        setIsAdmin(userEmailLower === "tin.lehoang5912@gmail.com");
      }
      setAuthReady(true);
    }, (err) => {
      setAuthReady(true);
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    });
    return unsub;
  }, [user]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProjects([]);
        setPackages([]);
        setConstructionItems([]);
        setSelectedProjectId(null);
        setSelectedPackageId(null);
        setSelectedItemId(null);
        setAuthReady(true);
        setLoading(false);
      }
    });
    return unsub;
  }, []);

  // Load Projects
  useEffect(() => {
    if (!user || !authReady) return;

    const projectsRef = collection(db, "projects");
    const unsubs: (() => void)[] = [];
    const localProjects = new Map<string, Project>();

    const syncProjects = () => {
      const projs = Array.from(localProjects.values());
      projs.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      setProjects(projs);
      
      if (projs.length === 0 && !isMigratingRef.current && !migrationCheckedRef.current) {
        checkAndMigrate(user);
      }
      setLoading(false);
    };

    const handleSnap = (snap: any) => {
      // Use docChanges to handle removals correctly across multiple listeners
      snap.docChanges().forEach((change: any) => {
        if (change.type === "removed") {
          localProjects.delete(change.doc.id);
        } else {
          localProjects.set(change.doc.id, { id: change.doc.id, ...change.doc.data() } as Project);
        }
      });
      syncProjects();
    };

    const handleError = (err: any, label: string) => {
      console.error(`Project listener [${label}] failed:`, err);
      // Only show error screen if we have absolutely no data and it's a critical error
      if (localProjects.size === 0 && label === "admin") {
        handleFirestoreError(err, OperationType.LIST, "projects");
      }
      setLoading(false);
    };

    if (isAdmin) {
      unsubs.push(onSnapshot(query(projectsRef), handleSnap, (err) => handleError(err, "admin")));
    } else {
      // 1. Owned Projects
      unsubs.push(onSnapshot(query(projectsRef, where("ownerId", "==", user.uid)), handleSnap, (err) => handleError(err, "owner")));
      
      // 2. Public Projects
      unsubs.push(onSnapshot(query(projectsRef, where("visibility", "==", "public")), handleSnap, (err) => handleError(err, "public")));
      
      // 3. Shared Projects (Modern Lowercase)
      if (user.email) {
        const lowerEmail = user.email.toLowerCase();
        unsubs.push(onSnapshot(query(projectsRef, where("sharedWith", "array-contains", lowerEmail)), handleSnap, (err) => handleError(err, "shared-lower")));
        
        // 4. Shared Projects (Legacy Case-Sensitive) - Only if different from lowercase
        if (user.email !== lowerEmail) {
          unsubs.push(onSnapshot(query(projectsRef, where("sharedWith", "array-contains", user.email)), handleSnap, (err) => handleError(err, "shared-legacy")));
        }
      }
    }

    return () => {
      unsubs.forEach(fn => fn());
    };
  }, [user, authReady, isAdmin]);

  // Load Global Settings
  useEffect(() => {
    if (!user) return;
    const settingsRef = doc(db, "settings", "global");
    const unsub = onSnapshot(settingsRef, (docSnap) => {
      if (docSnap.exists()) {
        setGlobalSettings(docSnap.data() as GlobalSettings);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, "settings/global"));
    return unsub;
  }, [user]);

  const globalSettingsTimeout = useRef<NodeJS.Timeout | null>(null);
  const pendingSettingsUpdates = useRef<Partial<GlobalSettings>>({});

  const handleUpdateGlobalSettings = async (updates: Partial<GlobalSettings>) => {
    if (isQuotaExceeded || !user) return;
    
    // Optimistic update
    setGlobalSettings(prev => ({ ...prev, ...updates }));
    
    // Accumulate updates
    pendingSettingsUpdates.current = { ...pendingSettingsUpdates.current, ...updates };

    if (globalSettingsTimeout.current) {
      clearTimeout(globalSettingsTimeout.current);
    }

    globalSettingsTimeout.current = setTimeout(async () => {
      const settingsRef = doc(db, "settings", "global");
      const updatesToApply = { ...pendingSettingsUpdates.current };
      pendingSettingsUpdates.current = {}; // Reset
      try {
        await safeWrite(() => setDoc(settingsRef, updatesToApply, { merge: true }));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, "settings/global");
      }
    }, 500);
  };

  // Load Packages when Project changes
  useEffect(() => {
    if (!user || !selectedProjectId) {
      setPackages([]);
      return;
    }
    const packagesRef = collection(db, `projects/${selectedProjectId}/packages`);
    const unsub = onSnapshot(packagesRef, (snap) => {
      const pkgs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Package));
      pkgs.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      setPackages(pkgs);
    }, (err) => handleFirestoreError(err, OperationType.GET, `projects/${selectedProjectId}/packages`));
    return unsub;
  }, [user, selectedProjectId]);

  // Load Construction Items when Package changes
  useEffect(() => {
    if (!user || !selectedProjectId || !selectedPackageId) {
      setConstructionItems([]);
      return;
    }
    const itemsRef = collection(db, `projects/${selectedProjectId}/packages/${selectedPackageId}/items`);
    const unsub = onSnapshot(itemsRef, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() } as ConstructionItem));
      items.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      setConstructionItems(items);
    }, (err) => handleFirestoreError(err, OperationType.GET, `projects/${selectedProjectId}/packages/${selectedPackageId}/items`));
    return unsub;
  }, [user, selectedProjectId, selectedPackageId]);

  // Load Item Data when Item changes
  useEffect(() => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) {
      setProjectInfo(null);
      setDataTables([]);
      setSelectedTableId(null);
      setMappings([]);
      setChecklists({});
      return;
    }

    const itemBasePath = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}`;

    // Load Data Tables
    const tablesRef = collection(db, `${itemBasePath}/tables`);
    const unsubTables = onSnapshot(tablesRef, async (snap) => {
      const tables = snap.docs.map(d => ({ id: d.id, ...d.data() } as DataTable));
      
      // Migration: If no tables exist, check if there's data in the old path
      if (tables.length === 0) {
        const oldDataPath = `${itemBasePath}/data`;
        const oldDataSnap = await getDocs(collection(db, oldDataPath));
        if (!oldDataSnap.empty) {
          const defaultTableRef = await safeWrite(() => addDoc(collection(db, `${itemBasePath}/tables`), {
            itemId: selectedItemId,
            ownerId: user.uid,
            name: "Bảng Dữ Liệu Mặc Định",
            module: "work", // Default to work for old data
            createdAt: Date.now()
          }));
          const batch = writeBatch(db);
          oldDataSnap.docs.forEach(oldDoc => {
            const newDocRef = doc(collection(db, `${itemBasePath}/tables/${defaultTableRef.id}/data`));
            batch.set(newDocRef, oldDoc.data());
            batch.delete(oldDoc.ref);
          });
          await safeWrite(() => batch.commit());
          return;
        }
      }

      setDataTables(tables);
      
      // Auto-select first table if none selected
      if (tables.length > 0 && !selectedTableId) {
        setSelectedTableId(tables[0].id!);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `${itemBasePath}/tables`));

    // Load Project Info
    const infoPath = `${itemBasePath}/projectInfo`;
    const infoRef = doc(db, infoPath, "main");
    const unsubInfo = onSnapshot(infoRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data() as ProjectInfo;
        setProjectInfo(data);
        if (data.checklistColumns) {
          setChecklistColumns(data.checklistColumns);
        }
        if (data.autoTickPass !== undefined) {
          setAutoTickPass(data.autoTickPass);
        }
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, infoPath));

    // Load Mappings
    const mapPath = `${itemBasePath}/mappings`;
    const mapRef = collection(db, mapPath);
    const unsubMap = onSnapshot(mapRef, (snap) => {
      setMappings(snap.docs.map(d => ({ id: d.id, ...d.data() } as Mapping)));
    }, (err) => handleFirestoreError(err, OperationType.GET, mapPath));

    // Load Checklists
    const checkPath = `${itemBasePath}/checklists`;
    const checkRef = collection(db, checkPath);
    const unsubCheck = onSnapshot(checkRef, (snap) => {
      const dict: Record<string, ChecklistContent> = {};
      snap.docs.forEach(d => {
        dict[d.id] = d.data() as ChecklistContent;
      });
      setChecklists(dict);
    }, (err) => handleFirestoreError(err, OperationType.GET, checkPath));

    return () => {
      unsubTables();
      unsubInfo();
      unsubMap();
      unsubCheck();
    };
  }, [user, selectedProjectId, selectedPackageId, selectedItemId]);

  // Load Table Rows when Table changes
  useEffect(() => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) {
      setData([]);
      return;
    }

    const dataPath = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`;
    const dataRef = collection(db, dataPath);
    const unsubData = onSnapshot(dataRef, (snap) => {
      const rows = snap.docs.map(d => ({ id: d.id, ...d.data() } as InspectionRow));
      rows.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      setData(rows);
    }, (err) => handleFirestoreError(err, OperationType.GET, dataPath));

    return unsubData;
  }, [user, selectedProjectId, selectedPackageId, selectedItemId, selectedTableId]);

  // Reset Table when Module changes
  useEffect(() => {
    if (selectedModule) {
      const moduleTables = dataTables.filter(t => t.module === selectedModule);
      if (moduleTables.length > 0) {
        if (!selectedTableId || !moduleTables.find(t => t.id === selectedTableId)) {
          setSelectedTableId(moduleTables[0].id!);
        }
      } else {
        setSelectedTableId(null);
      }
    }
  }, [selectedModule, dataTables]);

  const checkAndMigrate = async (u: User) => {
    if (isMigratingRef.current || migrationCheckedRef.current) return;
    
    isMigratingRef.current = true;
    setIsMigrating(true);
    try {
      const oldProjPath = `projects/${u.uid}`;
      const oldProjSnap = await getDoc(doc(db, oldProjPath));
      
      migrationCheckedRef.current = true; // Mark as checked even if it doesn't exist
      
      if (oldProjSnap.exists()) {
        console.log("Migration: Old data found. Migrating...");
        
        // 1. Create Default Project
        const projectRef = await safeWrite(() => addDoc(collection(db, "projects"), {
          name: "Khu thương mại, biệt thự và chung cư cao cấp",
          ownerId: u.uid,
          createdAt: Date.now(),
          visibility: 'private',
          sharedWith: [],
          index: 0
        }));
        
        // 2. Create Default Package
        const packageRef = await safeWrite(() => addDoc(collection(db, `projects/${projectRef.id}/packages`), {
          projectId: projectRef.id,
          ownerId: u.uid,
          name: "Cung cấp vật tư, thiết bị, quản lý và thi công xây dựng công trình",
          createdAt: Date.now()
        }));
        
        // 3. Create Default Item
        const itemRef = await safeWrite(() => addDoc(collection(db, `projects/${projectRef.id}/packages/${packageRef.id}/items`), {
          packageId: packageRef.id,
          ownerId: u.uid,
          name: "Thi công hồ bơi TD.04 và khu cây xanh cảnh quan CX.84",
          createdAt: Date.now()
        }));

        const itemId = itemRef.id;
        const itemBasePath = `projects/${projectRef.id}/packages/${packageRef.id}/items/${itemId}`;

        // 4. Migrate ProjectInfo
        const oldInfo = oldProjSnap.data() as ProjectInfo;
        await safeWrite(() => setDoc(doc(db, `${itemBasePath}/projectInfo`, "main"), {
          ...oldInfo,
          projectId: projectRef.id,
          packageId: packageRef.id,
          itemId: itemId,
          ownerId: u.uid
        }));

        // 5. Migrate Data Rows
        const dataSnap = await getDocs(collection(db, `projects/${u.uid}/data`));
        const dataBatch = writeBatch(db);
        dataSnap.forEach(d => {
          dataBatch.set(doc(collection(db, `${itemBasePath}/data`)), { ...d.data(), ownerId: u.uid });
        });
        await safeWrite(() => dataBatch.commit());

        // 6. Migrate Mappings
        const mapSnap = await getDocs(collection(db, `projects/${u.uid}/mappings`));
        const mapBatch = writeBatch(db);
        mapSnap.forEach(d => {
          mapBatch.set(doc(collection(db, `${itemBasePath}/mappings`)), { ...d.data(), ownerId: u.uid });
        });
        await safeWrite(() => mapBatch.commit());

        // 7. Migrate Checklists
        const checkSnap = await getDocs(collection(db, `projects/${u.uid}/checklists`));
        const checkBatch = writeBatch(db);
        checkSnap.forEach(d => {
          checkBatch.set(doc(db, `${itemBasePath}/checklists/${d.id}`), { ...d.data(), ownerId: u.uid });
        });
        await safeWrite(() => checkBatch.commit());

        console.log("Migration: Completed successfully.");
        
        // Set selection to the new item
        setSelectedProjectId(projectRef.id);
        setSelectedPackageId(packageRef.id);
        setSelectedItemId(itemId);
      }
    } catch (err) {
      console.error("Migration failed", err);
    } finally {
      isMigratingRef.current = false;
      setIsMigrating(false);
    }
  };

  const handleReorderProjects = async (reorderedProjects: Project[]) => {
    if (!user) return;
    setProjects(reorderedProjects); // Optimistic update
    try {
      const batch = writeBatch(db);
      reorderedProjects.forEach((proj, idx) => {
        const projRef = doc(db, "projects", proj.id!);
        batch.update(projRef, { index: idx });
      });
      await safeWrite(() => batch.commit());
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "projects/reorder");
    }
  };

  const handleReorderPackages = async (reorderedPackages: Package[]) => {
    if (!user || !selectedProjectId) return;
    setPackages(reorderedPackages); // Optimistic update
    try {
      const batch = writeBatch(db);
      reorderedPackages.forEach((pkg, idx) => {
        const pkgRef = doc(db, `projects/${selectedProjectId}/packages`, pkg.id!);
        batch.update(pkgRef, { index: idx });
      });
      await safeWrite(() => batch.commit());
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/reorder`);
    }
  };

  const handleReorderItems = async (reorderedItems: ConstructionItem[]) => {
    if (!user || !selectedProjectId || !selectedPackageId) return;
    setConstructionItems(reorderedItems); // Optimistic update
    try {
      const batch = writeBatch(db);
      reorderedItems.forEach((item, idx) => {
        const itemRef = doc(db, `projects/${selectedProjectId}/packages/${selectedPackageId}/items`, item.id!);
        batch.update(itemRef, { index: idx });
      });
      await safeWrite(() => batch.commit());
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/reorder`);
    }
  };

  const handleCreateProject = async (name: string) => {
    if (!user) return;
    try {
      await safeWrite(() => addDoc(collection(db, "projects"), {
        name,
        ownerId: user.uid,
        createdAt: Date.now(),
        index: projects.length,
        visibility: 'private',
        sharedWith: []
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, "projects");
    }
  };

  const handleUpdateProject = async (id: string, updates: Partial<Project>) => {
    if (!user) return;
    try {
      await safeWrite(() => updateDoc(doc(db, "projects", id), updates));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${id}`);
    }
  };

  const handleJoinProject = async (code: string) => {
    if (!user || !user.email) return;
    const userEmail = user.email.toLowerCase();
    try {
      const q = query(collection(db, "projects"), where("projectCode", "==", code.toUpperCase()), limit(1));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        alert("Không tìm thấy dự án với mã CODE này. Vui lòng kiểm tra lại.");
        throw new Error("Project not found");
      }
      
      const projectDoc = snap.docs[0];
      const projectData = projectDoc.data() as Project;
      
      if (projectData.ownerId === user.uid) {
        alert("Bạn đã là chủ sở hữu của dự án này.");
        return;
      }
      
      const sharedWith = projectData.sharedWith || [];
      const normalizedSharedWith = sharedWith.map(e => e.toLowerCase());
      
      if (!normalizedSharedWith.includes(userEmail)) {
        await safeWrite(() => updateDoc(doc(db, "projects", projectDoc.id), {
          sharedWith: [...sharedWith, userEmail],
          visibility: projectData.visibility === 'private' ? 'shared' : projectData.visibility
        }));
        alert(`Chào mừng! Bạn đã được thêm vào dự án: ${projectData.name}`);
      } else {
        alert("Bạn đã có quyền truy cập dự án này.");
      }
    } catch (err: any) {
      console.error("Join project failed", err);
      if (err.message === "Project not found") throw err;
      handleFirestoreError(err, OperationType.WRITE, "projects/join");
      throw err;
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    try {
      await safeWrite(() => deleteDoc(doc(db, "projects", id)));
      if (selectedProjectId === id) {
        setSelectedProjectId(null);
        setSelectedPackageId(null);
        setSelectedItemId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${id}`);
    }
  };

  const handleUpdatePackage = async (id: string, updates: Partial<Package>) => {
    if (!user || !selectedProjectId) return;
    try {
      await safeWrite(() => updateDoc(doc(db, `projects/${selectedProjectId}/packages`, id), updates));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${id}`);
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!user || !selectedProjectId) return;
    try {
      await safeWrite(() => deleteDoc(doc(db, `projects/${selectedProjectId}/packages`, id)));
      if (selectedPackageId === id) {
        setSelectedPackageId(null);
        setSelectedItemId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${selectedProjectId}/packages/${id}`);
    }
  };

  const handleUpdateItem = async (id: string, updates: Partial<ConstructionItem>) => {
    if (!user || !selectedProjectId || !selectedPackageId) return;
    try {
      await safeWrite(() => updateDoc(doc(db, `projects/${selectedProjectId}/packages/${selectedPackageId}/items`, id), updates));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${id}`);
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (!user || !selectedProjectId || !selectedPackageId) return;
    try {
      await safeWrite(() => deleteDoc(doc(db, `projects/${selectedProjectId}/packages/${selectedPackageId}/items`, id)));
      if (selectedItemId === id) {
        setSelectedItemId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${id}`);
    }
  };

  const handleCreatePackage = async (projectId: string, name: string) => {
    if (!user) return;
    try {
      await safeWrite(() => addDoc(collection(db, `projects/${projectId}/packages`), {
        projectId,
        ownerId: user.uid,
        name,
        createdAt: Date.now(),
        index: packages.length
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${projectId}/packages`);
    }
  };

  const handleCreateItem = async (packageId: string, name: string) => {
    if (!user || !selectedProjectId) return;
    try {
      const itemRef = await safeWrite(() => addDoc(collection(db, `projects/${selectedProjectId}/packages/${packageId}/items`), {
        packageId,
        ownerId: user.uid,
        name,
        createdAt: Date.now(),
        index: constructionItems.length
      }));
      
      // Initialize ProjectInfo for the new item
      await safeWrite(() => setDoc(doc(db, `projects/${selectedProjectId}/packages/${packageId}/items/${itemRef.id}/projectInfo`, "main"), {
        projectId: selectedProjectId,
        packageId: packageId,
        itemId: itemRef.id,
        ownerId: user.uid,
        projectName: projects.find(p => p.id === selectedProjectId)?.name || "",
        packageName: packages.find(p => p.id === packageId)?.name || "",
        categoryName: name,
        location: "",
        contractNumber: "",
        investor: "",
        bqlda: "",
        tvgs: "",
        contractor: "",
        prefix: ""
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `projects/${selectedProjectId}/packages/${packageId}/items`);
    }
  };

  const handleSelectProject = (id: string) => {
    setSelectedProjectId(id);
    setSelectedPackageId(null);
    setSelectedItemId(null);
    setSelectedModule(null);
  };

  const handleSelectPackage = (id: string) => {
    setSelectedPackageId(id);
    setSelectedItemId(null);
    setSelectedModule(null);
  };

  const handleCreateDataTable = async (name: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedModule) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables`;
    try {
      const docRef = await safeWrite(() => addDoc(collection(db, path), {
        itemId: selectedItemId,
        ownerId: user.uid,
        name,
        module: selectedModule,
        createdAt: Date.now()
      }));
      setSelectedTableId(docRef.id);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleDeleteDataTable = async (tableId: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${tableId}`;
    try {
      await safeWrite(() => deleteDoc(doc(db, path)));
      if (selectedTableId === tableId) {
        setSelectedTableId(null);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleSaveProject = async (info: ProjectInfo) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/projectInfo/main`;
    try {
      const sanitizedInfo = { ...info, ownerId: user.uid };
      Object.keys(sanitizedInfo).forEach(key => {
        if ((sanitizedInfo as any)[key] === undefined) {
          (sanitizedInfo as any)[key] = "";
        }
      });
      await safeWrite(() => setDoc(doc(db, path), sanitizedInfo));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleAddRow = async () => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    const newRow: InspectionRow = {
      itemCode: "",
      zoneCode: "",
      docNumber: "",
      areaName: "",
      inspectionDate: format(new Date(), "yyyy-MM-dd"),
      inspectionTime: format(new Date(), "HH:mm"),
      clientRep: projectInfo?.clientSigner || "",
      tvgsRep: projectInfo?.tvgsSigner || "",
      contractorRep: projectInfo?.contractorSigner || "",
      status: "Nháp",
      drawingCode: "",
      index: data.length + 1
    };
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`;
    try {
      await safeWrite(() => addDoc(collection(db, path), { ...newRow, ownerId: user.uid }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleUploadImages = async (files: FileList | null) => {
    if (!files || files.length === 0 || !user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    
    setIsUploadingImages(true);
    const initialFiles = Array.from(files).map(f => ({
      id: Math.random().toString(36).substring(7),
      name: f.name,
      size: f.size,
      status: 'Đang chờ'
    }));
    setUploadingFiles(initialFiles);
    setUploadProgress({ current: 0, total: files.length });
    
    try {
      const fileArray = Array.from(files);
      
      // Resize and convert to base64
      const resizeImage = async (file: File, index: number): Promise<{ base64: string, mimeType: string }> => {
        setUploadingFiles(prev => prev.map((f, i) => i === index ? { ...f, status: 'Đang nén...' } : f));
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              let width = img.width;
              let height = img.height;
              const maxDim = 1200; // Resize to max 1200px for speed and cost
              
              if (width > height) {
                if (width > maxDim) {
                  height *= maxDim / width;
                  width = maxDim;
                }
              } else {
                if (height > maxDim) {
                  width *= maxDim / height;
                  height = maxDim;
                }
              }
              
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx?.drawImage(img, 0, 0, width, height);
              const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
              setUploadingFiles(prev => prev.map((f, i) => i === index ? { ...f, status: 'Sẵn sàng' } : f));
              resolve({ base64: dataUrl.split(',')[1], mimeType: 'image/jpeg' });
            };
            img.src = e.target?.result as string;
          };
          reader.readAsDataURL(file);
        });
      };

      const images = await Promise.all(fileArray.map((file, idx) => resizeImage(file, idx)));

      setUploadingFiles(prev => prev.map(f => ({ ...f, status: 'AI đang xử lý...' })));
      
      const results: any[] = [];
      for (let i = 0; i < images.length; i++) {
        setUploadingFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'AI đang bóc tách...' } : f));
        const result = await extractMaterialDataFromImage(images[i]);
        results.push(result);
        setUploadingFiles(prev => prev.map((f, idx) => idx === i ? { ...f, status: result ? 'Hoàn tất AI' : 'Lỗi AI' } : f));
        
        // Conservative delay between calls to stay under rate limits
        await delay(3500);
      }
      
      const validResults = results
        .map((r, idx) => ({ extracted: r, idx }))
        .filter(item => item.extracted !== null && Object.keys(item.extracted).length > 0);
      
      if (validResults.length > 0) {
        setPendingExtractedData(validResults);
        setCurrentProcessingIdx(0);
        
        const firstNeedsBrand = validResults[0].extracted.quantityDetails?.some((q: any) => !q.specification);
        if (firstNeedsBrand) {
          setIsBrandModalOpen(true);
        } else {
          processExtractedData(validResults, 0, "");
        }
      } else {
        setIsUploadingImages(false);
        setUploadingFiles([]);
      }
    } catch (error) {
      console.error("Error uploading images:", error);
      setUploadingFiles(prev => prev.map(f => ({ ...f, status: 'Lỗi' })));
      setTimeout(() => setIsUploadingImages(false), 3000);
    }
  };

  const handleImportExcel = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.xlsx, .xls, .csv';
    
    input.onchange = async (e: any) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;

      try {
        const reader = new FileReader();
        reader.onload = async (evt) => {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];
          const dataFromExcel: any[] = XLSX.utils.sheet_to_json(ws);

          if (dataFromExcel.length === 0) {
            alert("File Excel không có dữ liệu!");
            return;
          }

          // Map column names to our InspectionRow fields
          const fieldMapping: Record<string, string[]> = {
            itemCode: ['Mã công tác', 'Mã hạng mục', 'Item Code', 'Ma hang muc', 'Ma cong tac'],
            zoneCode: ['Mã phân khu', 'Phân khu', 'Zone Code', 'Ma phan khu', 'Phu khu'],
            docNumber: ['Số hiệu hồ sơ', 'Số hiệu', 'HS', 'Doc Number', 'So hieu', 'So hieu ho so'],
            areaName: ['Khu vực', 'Khu vực nghiệm thu', 'Area Name', 'Khu vuc'],
            inspectionDate: ['Ngày nghiệm thu', 'Ngày', 'Date', 'Ngay nghiem thu', 'Ngay'],
            inspectionTime: ['Giờ nghiệm thu', 'Giờ', 'Time', 'Gio nghiem thu', 'Gio'],
            drawingCode: ['Bản vẽ', 'Mã bản vẽ', 'Drawing', 'Ban ve', 'Ma ban ve'],
            status: ['Trạng thái', 'Status', 'Trang thai']
          };

          const batch = writeBatch(db);
          const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`;
          const mappingPath = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings`;
          
          let importCount = 0;
          const startIndex = data.length > 0 ? (Math.max(...data.map(r => r.index || 0), 0)) : 0;

          // tracking existing mappings to avoid duplicates
          const existingMappingKeys = new Set(mappings.map(m => `${m.type}-${m.code}`));
          const newMappingsInBatch = new Set<string>();

          dataFromExcel.forEach((excelRow, idx) => {
            const newRow: Partial<InspectionRow> = {
              itemCode: "",
              zoneCode: "",
              docNumber: "",
              areaName: "",
              inspectionDate: new Date().toISOString().split('T')[0],
              inspectionTime: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
              clientRep: projectInfo?.clientSigner || "",
              tvgsRep: projectInfo?.tvgsSigner || "",
              contractorRep: projectInfo?.contractorSigner || "",
              status: "Nháp",
              index: startIndex + idx + 1,
              quantityDetails: []
            };

            const itemNameFromExcel = excelRow['Tên hạng mục'] || excelRow['Ten hang muc'] || excelRow['Item Name'] || "";
            const zoneNameFromExcel = excelRow['Tên phân khu'] || excelRow['Ten phan khu'] || excelRow['Zone Name'] || "";

            // Try to find matching columns
            Object.entries(fieldMapping).forEach(([field, alternatives]) => {
              const matchedKey = Object.keys(excelRow).find(key => 
                alternatives.some(alt => key.toLowerCase().includes(alt.toLowerCase())) ||
                key.toLowerCase() === field.toLowerCase()
              );
              if (matchedKey) {
                let value = excelRow[matchedKey];
                
                // Special handling for dates if they are Excel serial numbers
                if (field === 'inspectionDate' && typeof value === 'number') {
                  const date = new Date((value - 25569) * 86400 * 1000);
                  value = date.toISOString().split('T')[0];
                }

                (newRow as any)[field] = String(value || "").trim();
              }
            });

            // Auto-define mappings if missing
            const itemCode = (newRow.itemCode || "").trim();
            const zoneCode = (newRow.zoneCode || "").trim();

            if (itemCode && !existingMappingKeys.has(`item-${itemCode}`) && !newMappingsInBatch.has(`item-${itemCode}`)) {
              const mappingRef = doc(collection(db, mappingPath));
              batch.set(mappingRef, {
                code: itemCode,
                name: itemNameFromExcel || itemCode,
                type: 'item',
                module: selectedModule || 'work',
                ownerId: user.uid
              });
              newMappingsInBatch.add(`item-${itemCode}`);
            }

            if (zoneCode && !existingMappingKeys.has(`zone-${zoneCode}`) && !newMappingsInBatch.has(`zone-${zoneCode}`)) {
              const mappingRef = doc(collection(db, mappingPath));
              batch.set(mappingRef, {
                code: zoneCode,
                name: zoneNameFromExcel || zoneCode,
                type: 'zone',
                module: selectedModule || 'work',
                ownerId: user.uid
              });
              newMappingsInBatch.add(`zone-${zoneCode}`);
            }

            const docRef = doc(collection(db, path));
            batch.set(docRef, { ...newRow, ownerId: user.uid });
            importCount++;
          });

          await safeWrite(() => batch.commit());
          alert(`Đã nhập thành công ${importCount} dòng dữ liệu từ Excel.`);
        };
        reader.readAsBinaryString(file);
      } catch (error) {
        console.error("Error importing Excel:", error);
        alert("Lỗi khi nhập file Excel. Vui lòng kiểm tra lại định dạng file.");
      }
    };
    input.click();
  };

  const handleClearData = async () => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) {
      console.log("handleClearData: Missing required IDs", { selectedProjectId, selectedPackageId, selectedItemId, selectedTableId });
      return;
    }
    
    const confirmClear = window.confirm("Bạn có chắc chắn muốn XÓA TẤT CẢ dữ liệu trong bảng này không? Hành động này không thể hoàn tác.");
    if (!confirmClear) return;

    try {
      const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`;
      console.log("handleClearData: Clearing path", path);
      
      const q = query(collection(db, path));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        alert("Bảng hiện tại không có dữ liệu để xóa.");
        return;
      }

      const totalDocs = snapshot.docs.length;
      console.log(`handleClearData: Deleting ${totalDocs} documents...`);

      // Firestore batch limit is 500
      const BATCH_SIZE = 450;
      const docs = snapshot.docs;
      
      for (let i = 0; i < docs.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        const chunk = docs.slice(i, i + BATCH_SIZE);
        chunk.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await safeWrite(() => batch.commit());
        console.log(`handleClearData: Deleted chunk ${i / BATCH_SIZE + 1}`);
      }

      alert(`Đã xóa thành công ${totalDocs} dòng dữ liệu.`);
    } catch (error) {
      console.error("Error clearing data:", error);
      alert("Lỗi khi xóa dữ liệu: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const processExtractedData = async (allData: {extracted: any, idx: number}[], startIndex: number, brandForCurrent: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    
    const batch = writeBatch(db);
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data`;
    
    const currentItem = allData[startIndex];
    const quantityDetails = (currentItem.extracted.quantityDetails || []).map((q: any) => ({
      ...q,
      id: q.id || crypto.randomUUID(),
      specification: q.specification || brandForCurrent
    }));

    const newRow: InspectionRow = {
      itemCode: currentItem.extracted.itemCode || "",
      zoneCode: currentItem.extracted.zoneCode || "",
      docNumber: "",
      areaName: currentItem.extracted.areaName || "",
      inspectionDate: currentItem.extracted.inspectionDate || new Date().toISOString().split('T')[0],
      inspectionTime: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false }),
      clientRep: projectInfo?.clientSigner || "",
      tvgsRep: projectInfo?.tvgsSigner || "",
      contractorRep: projectInfo?.contractorSigner || "",
      status: "Nháp",
      index: data.length + startIndex + 1,
      quantityDetails: quantityDetails
    };
    
    const docRef = doc(collection(db, path));
    batch.set(docRef, { ...newRow, ownerId: user.uid });

    let nextIdx = startIndex + 1;
    while (nextIdx < allData.length) {
      const nextItem = allData[nextIdx];
      const nextNeedsBrand = nextItem.extracted.quantityDetails?.some((q: any) => !q.specification);
      
      if (nextNeedsBrand) {
        await safeWrite(() => batch.commit());
        setCurrentProcessingIdx(nextIdx);
        setCurrentBrandInput("");
        setIsBrandModalOpen(true);
        return;
      } else {
        const nextQtyDetails = (nextItem.extracted.quantityDetails || []).map((q: any) => ({
          ...q,
          id: q.id || crypto.randomUUID()
        }));
        
        const nextRow: InspectionRow = {
          ...newRow,
          itemCode: nextItem.extracted.itemCode || "",
          zoneCode: nextItem.extracted.zoneCode || "",
          areaName: nextItem.extracted.areaName || "",
          inspectionDate: nextItem.extracted.inspectionDate || new Date().toISOString().split('T')[0],
          index: data.length + nextIdx + 1,
          quantityDetails: nextQtyDetails
        };
        const nextDocRef = doc(collection(db, path));
        batch.set(nextDocRef, { ...nextRow, ownerId: user.uid });
        nextIdx++;
      }
    }

    await safeWrite(() => batch.commit());
    setIsUploadingImages(false);
    setUploadingFiles([]);
    setIsBrandModalOpen(false);
    setCurrentBrandInput("");
  };

  const updateTimeout = React.useRef<Record<string, NodeJS.Timeout>>({});

  const handleUpdateRow = async (id: string, updates: Partial<InspectionRow>) => {
    if (isQuotaExceeded || !user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    
    // Auto-fill material name and signers if itemCode changes in material module
    if (updates.itemCode && selectedModule === "material") {
      const row = data.find(r => r.id === id);
      const mapping = mappings.find(m => m.type === "item" && m.code === updates.itemCode && m.module === "material");
      
      if (mapping) {
        // Auto-fill quantity details if empty
        if (row && (!row.quantityDetails || row.quantityDetails.length === 0)) {
          updates.quantityDetails = [{
            id: Math.random().toString(36).substr(2, 9),
            name: mapping.name,
            specification: "",
            quantity: 0,
            unit: "",
            notes: ""
          }];
        }
        
        // Auto-fill signers if they are provided in the mapping
        if (mapping.clientSigner) updates.clientRep = mapping.clientSigner;
        if (mapping.tvgsSigner) updates.tvgsRep = mapping.tvgsSigner;
        if (mapping.contractorSigner) updates.contractorRep = mapping.contractorSigner;
      }
    }

    // Update local state immediately for responsiveness
    setData(prev => prev.map(row => row.id === id ? { ...row, ...updates } : row));

    // Clear existing timeout for this row
    if (updateTimeout.current[id]) {
      clearTimeout(updateTimeout.current[id]);
    }

    // Set new timeout
    updateTimeout.current[id] = setTimeout(async () => {
      const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
      try {
        const sanitizedUpdates = { ...updates };
        Object.keys(sanitizedUpdates).forEach(key => {
          if ((sanitizedUpdates as any)[key] === undefined) {
            (sanitizedUpdates as any)[key] = "";
          }
        });
        await safeWrite(() => updateDoc(doc(db, path), sanitizedUpdates));
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }, 500);
  };

  const handleDeleteRow = async (id: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !selectedTableId) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/tables/${selectedTableId}/data/${id}`;
    try {
      await safeWrite(() => deleteDoc(doc(db, path)));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleAddMapping = async (type: "item" | "zone", data?: Partial<Mapping>) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings`;
    try {
      await safeWrite(() => addDoc(collection(db, path), {
        code: data?.code || "",
        name: data?.name || "",
        clientSigner: data?.clientSigner || "",
        tvgsSigner: data?.tvgsSigner || "",
        contractorSigner: data?.contractorSigner || "",
        type,
        module: selectedModule || "work",
        ownerId: user.uid
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleUpdateMapping = async (id: string, updates: Partial<Mapping>) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings/${id}`;
    
    // Trim code if it's being updated
    const finalUpdates = { ...updates };
    if (finalUpdates.code !== undefined) {
      finalUpdates.code = finalUpdates.code.trim();
    }
    Object.keys(finalUpdates).forEach(key => {
      if ((finalUpdates as any)[key] === undefined) {
        (finalUpdates as any)[key] = "";
      }
    });

    try {
      await safeWrite(() => updateDoc(doc(db, path), finalUpdates));
      
      // Auto-generate checklist if it's an item and both code and name are present
      const currentItem = mappings.find(m => m.id === id);
      if (currentItem && currentItem.type === "item") {
        const finalCode = (finalUpdates.code !== undefined ? finalUpdates.code : currentItem.code)?.trim();
        const finalName = (finalUpdates.name !== undefined ? finalUpdates.name : currentItem.name)?.trim();
        
        if (finalCode && finalName && !checklists[sanitizeId(finalCode)]) {
          // Trigger generation if name was updated, or if code was updated and name was already there
          if (updates.name || (updates.code !== undefined && currentItem.name)) {
            handleGenerateChecklist(finalCode);
          }
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleImportTemplate = async (templateKey: keyof typeof PROJECT_TEMPLATES) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    const template = PROJECT_TEMPLATES[templateKey];
    if (!template) return;

    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings`;
    try {
      const batch = writeBatch(db);
      template.items.forEach(item => {
        const newDocRef = doc(collection(db, path));
        batch.set(newDocRef, {
          code: item.code,
          name: item.name,
          clientSigner: "",
          tvgsSigner: "",
          contractorSigner: "",
          type: "item",
          module: selectedModule || "work",
          ownerId: user.uid
        });
      });
      await safeWrite(() => batch.commit());
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const [isGeneratingItems, setIsGeneratingItems] = useState(false);
  const handleAIGenerateItems = async (description: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    setIsGeneratingItems(true);
    try {
      const items = await generateProjectItems(description);
      const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings`;
      const batch = writeBatch(db);
      items.forEach(item => {
        const newDocRef = doc(collection(db, path));
        batch.set(newDocRef, {
          code: item.code,
          name: item.name,
          clientSigner: "",
          tvgsSigner: "",
          contractorSigner: "",
          type: "item",
          module: selectedModule || "work",
          ownerId: user.uid
        });
      });
      await safeWrite(() => batch.commit());
    } catch (err) {
      alert("Lỗi khi tạo danh mục bằng AI: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsGeneratingItems(false);
    }
  };

  const handleImportFromLibrary = async (mapping: Mapping, checklist?: ChecklistContent) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    
    // 1. Add Mapping
    await handleAddMapping("item", {
      code: mapping.code,
      name: mapping.name,
      clientSigner: mapping.clientSigner,
      tvgsSigner: mapping.tvgsSigner,
      contractorSigner: mapping.contractorSigner
    });

    // 2. Add Checklist if exists
    if (checklist) {
      await handleUpdateChecklist(checklist);
    }
  };

  const handleDeleteMapping = async (id: string) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings/${id}`;
    try {
      await safeWrite(() => deleteDoc(doc(db, path)));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const handleGenerateChecklist = async (itemCode: string, style: "simple" | "professional" = "professional") => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !itemCode) return;
    const item = mappings.find(m => m.type === "item" && (m.module === "work" || !m.module) && m.code.trim() === itemCode.trim());
    if (!item || !item.name || !item.name.trim()) {
      console.warn(`[Checklist] Cannot generate: Item not found or name is empty for code ${itemCode}`);
      return;
    }
    
    try {
      console.log(`[Checklist] Starting generation for: ${item.name} with style: ${style}`);
      const generatedData = await generateChecklist(item.name, style);
      const contents = generatedData.checklist;
      const standard = generatedData.standard;

      if (!contents || contents.length === 0) {
        throw new Error(`Không có nội dung được tạo cho hạng mục: ${item.name}`);
      }
      const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/checklists/${sanitizeId(itemCode)}`;
      await safeWrite(() => setDoc(doc(db, path), {
        itemCode: itemCode.trim(),
        contents,
        ownerId: user.uid
      }));

      // Update the mapping with the generated standard if it doesn't have one
      if (item.id && (!item.standard || item.standard.trim() === "")) {
        const mappingPath = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/mappings/${item.id}`;
        await safeWrite(() => updateDoc(doc(db, mappingPath), {
          standard: standard || ""
        }));
      }

      console.log(`[Checklist] Successfully saved checklist for: ${itemCode}`);
      return true;
    } catch (err) {
      console.error(`[Checklist] Error generating for ${itemCode}:`, err);
      const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/checklists/${sanitizeId(itemCode)}`;
      handleFirestoreError(err, OperationType.WRITE, path);
      throw err;
    }
  };

  const handleUpdateChecklist = async (checklist: ChecklistContent) => {
    if (!user || !selectedProjectId || !selectedPackageId || !selectedItemId || !checklist.itemCode) return;
    const path = `projects/${selectedProjectId}/packages/${selectedPackageId}/items/${selectedItemId}/checklists/${sanitizeId(checklist.itemCode)}`;
    try {
      const sanitizedChecklist = { ...checklist };
      Object.keys(sanitizedChecklist).forEach(key => {
        if ((sanitizedChecklist as any)[key] === undefined) {
          (sanitizedChecklist as any)[key] = "";
        }
      });
      await safeWrite(() => setDoc(doc(db, path), {
        ...sanitizedChecklist,
        itemCode: checklist.itemCode.trim(),
        ownerId: user.uid
      }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const handleGenerateAllChecklists = async () => {
    console.log("[Checklist] handleGenerateAllChecklists called");
    if (!user) {
      alert("Lỗi: Bạn chưa đăng nhập.");
      return;
    }
    
    if (isGeneratingAll) {
      alert("Hệ thống đang xử lý, vui lòng đợi...");
      return;
    }
    
    // Filter items that have both code and name (trimmed) and are work items
    const items = mappings.filter(m => m.type === "item" && (m.module === "work" || !m.module) && m.code?.trim() && m.name?.trim());
    console.log(`[Checklist] Total mappings: ${mappings.length}, Valid items: ${items.length}`);

    if (items.length === 0) {
      alert("Không tìm thấy hạng mục nào có đủ Mã và Tên để tạo Checklist. Vui lòng kiểm tra lại danh sách.");
      return;
    }
    
    setItemsToGenerate(items);
    setGenerateProgress(
      items.reduce((acc, item) => {
        const hasChecklist = !!checklists[sanitizeId(item.code)];
        acc[item.code] = hasChecklist ? "success" : "pending";
        return acc;
      }, {} as Record<string, "pending" | "loading" | "success" | "error">)
    );
    setGenerateModalOpen(true);
  };

  const startGeneratingAllChecklists = async () => {
    setIsGeneratingAll(true);
    let successCount = 0;
    let failCount = 0;

    try {
      for (const item of itemsToGenerate) {
        if (generateProgress[item.code] === "success") {
          continue;
        }
        
        setGenerateProgress(prev => ({ ...prev, [item.code]: "loading" }));
        try {
          console.log(`[Checklist] Processing: ${item.code} with style: ${checklistStyle}`);
          await handleGenerateChecklist(item.code, checklistStyle);
          await new Promise(resolve => setTimeout(resolve, 100)); // Throttle writes
          setGenerateProgress(prev => ({ ...prev, [item.code]: "success" }));
          successCount++;
        } catch (err) {
          console.error(`[Checklist] Failed for ${item.code}:`, err);
          setGenerateProgress(prev => ({ ...prev, [item.code]: "error" }));
          failCount++;
        }
      }
      
      if (failCount === 0) {
        alert(`Hoàn thành! Đã tạo xong ${successCount} Checklist.`);
      } else {
        alert(`Kết quả: ${successCount} thành công, ${failCount} thất bại. Vui lòng thử lại các mục lỗi.`);
      }
    } catch (err) {
      console.error("[Checklist] Fatal error:", err);
      alert("Lỗi hệ thống trong quá trình tạo Checklist.");
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const triggerPrintDocs = (start: number, end: number) => {
    console.log(`triggerPrintDocs: ${start} to ${end}`);
    if (data.length === 0) {
      alert("Không có dữ liệu để xuất hồ sơ! Vui lòng thêm dữ liệu vào bảng Data.");
      return;
    }
    flushSync(() => {
      setPrintType("docs");
      setPrintRange({ start, end });
    });
    // Wait a bit longer for complex React trees to render
    setTimeout(() => handlePrint(), 1000);
  };

  const handlePrintCover = () => {
    console.log("handlePrintCover");
    if (!projectInfo) {
      alert("Vui lòng hoàn tất thiết lập dự án trước khi in bìa.");
      return;
    }
    flushSync(() => {
      setPrintType("cover");
      setPrintRange(null);
    });
    setTimeout(() => handlePrint(), 800);
  };

  const triggerPrintList = () => {
    console.log("triggerPrintList");
    if (data.length === 0) {
      alert("Không có dữ liệu để xuất danh mục!");
      return;
    }
    setSelectedExportIds(data.map(r => r.id!));
    setIsExportListModalOpen(true);
  };

  const handlePrintRange = () => {
    const start = parseInt(printStartNum);
    const end = parseInt(printEndNum || data.length.toString());
    
    if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
      alert("Vui lòng nhập dải in hợp lệ (Bắt đầu >= 1, Kết thúc >= Bắt đầu)");
      return;
    }
    
    if (end > data.length) {
      alert(`Dải in vượt quá số lượng hồ sơ hiện có (${data.length})`);
      return;
    }

    setIsPrintRangeModalOpen(false);
    
    flushSync(() => {
      setPrintType("docs");
      setPrintRange({ start, end });
    });
    
    setTimeout(() => handlePrint(), 1000);
  };

  const handleExportWordRange = () => {
    const start = parseInt(printStartNum);
    const end = parseInt(printEndNum || data.length.toString());
    
    if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
      alert("Vui lòng nhập dải in hợp lệ (Bắt đầu >= 1, Kết thúc >= Bắt đầu)");
      return;
    }
    
    if (end > data.length) {
      alert(`Dải in vượt quá số lượng hồ sơ hiện có (${data.length})`);
      return;
    }

    setIsPrintRangeModalOpen(false);
    
    flushSync(() => {
      setPrintType("docs");
      setPrintRange({ start, end });
    });
    
    setTimeout(() => {
      if (!printRef.current) return;
      
      let htmlContent = printRef.current.innerHTML;
      
      // Add explicit MS Word page breaks between pages
      let first = true;
      htmlContent = htmlContent.replace(/<div[^>]*class="([^"]*print-container[^"]*)"[^>]*>/gi, (match) => {
        if (first) {
          first = false;
          return match;
        }
        return '<br clear="all" style="mso-special-character:line-break;page-break-before:always" />\n' + match;
      });

      // Inject explicit alignments for MS Word compatibility
      htmlContent = htmlContent.replace(/<div([^>]*)class="([^"]*text-center[^"]*)"([^>]*)>/gi, '<div$1class="$2"$3 align="center" style="text-align: center;">');
      htmlContent = htmlContent.replace(/<p([^>]*)class="([^"]*text-center[^"]*)"([^>]*)>/gi, '<p$1class="$2"$3 align="center" style="text-align: center;">');
      htmlContent = htmlContent.replace(/<div([^>]*)class="([^"]*text-right[^"]*)"([^>]*)>/gi, '<div$1class="$2"$3 align="right" style="text-align: right;">');
      htmlContent = htmlContent.replace(/<p([^>]*)class="([^"]*text-right[^"]*)"([^>]*)>/gi, '<p$1class="$2"$3 align="right" style="text-align: right;">');
      htmlContent = htmlContent.replace(/<div([^>]*)class="([^"]*text-justify[^"]*)"([^>]*)>/gi, '<div$1class="$2"$3 align="justify" style="text-align: justify;">');
      htmlContent = htmlContent.replace(/<p([^>]*)class="([^"]*text-justify[^"]*)"([^>]*)>/gi, '<p$1class="$2"$3 align="justify" style="text-align: justify;">');

      // Add HTML bold/italic formatting natively for Word
      htmlContent = htmlContent.replace(/<span([^>]*)class="([^"]*font-bold[^"]*)"([^>]*)>(.*?)<\/span>/gis, '<span$1class="$2"$3><b>$4</b></span>');
      htmlContent = htmlContent.replace(/<div([^>]*)class="([^"]*font-bold[^"]*)"([^>]*)>(.*?)<\/div>/gis, '<div$1class="$2"$3><b>$4</b></div>');
      htmlContent = htmlContent.replace(/<span([^>]*)class="([^"]*italic[^"]*)"([^>]*)>(.*?)<\/span>/gis, '<span$1class="$2"$3><i>$4</i></span>');
      htmlContent = htmlContent.replace(/<div([^>]*)class="([^"]*italic[^"]*)"([^>]*)>(.*?)<\/div>/gis, '<div$1class="$2"$3><i>$4</i></div>');

      // Sanitize class names for MS Word CSS parser
      htmlContent = htmlContent.replace(/class="([^"]*)"/g, (match, classes) => {
        return `class="${classes.replace(/\[/g, '_').replace(/\]/g, '_').replace(/\//g, '-').replace(/\./g, '_')}"`;
      });

      const header = `
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<style>
  @page WordSection1 {
    size: 595.3pt 841.9pt; /* A4 */
    margin: 42.5pt 30.0pt 42.5pt 70.9pt; /* 15mm 10mm 15mm 25mm approx */
    mso-header-margin: 35.4pt;
    mso-footer-margin: 35.4pt;
    mso-paper-source: 0;
  }
  div.WordSection1 {
    page: WordSection1;
  }
  body, p, table, h1, h2, h3, h4, h5, h6, div, span { 
    font-family: 'Times New Roman', serif !important; 
  }
  table { 
    border-collapse: collapse; 
    width: 100%; 
    border: 1px solid black; 
  }
  th, td { 
    border: 1px solid black; 
    padding: 4px; 
  }
  table.border-none, table.border-none th, table.border-none td { border: none !important; }
  .print-container { width: 100%; }
  
  /* Tailwind Equivalents for Word Export */
  .text-center { text-align: center; }
  .text-right { text-align: right; }
  .text-justify { text-align: justify; }
  .font-bold { font-weight: bold; }
  .italic { font-style: italic; }
  .uppercase { text-transform: uppercase; }
  .leading-snug { line-height: 1.375; }
  
  /* Layout Paddings and Margins */
  .p-0 { padding: 0px; }
  .p-1 { padding: 4px; }
  .p-1_5 { padding: 6px; }
  .p-2 { padding: 8px; }
  .p-4 { padding: 16px; }
  .p-8 { padding: 32px; }
  .p-12 { padding: 48px; }

  .px-2 { padding-left: 8px; padding-right: 8px; }
  .px-4 { padding-left: 16px; padding-right: 16px; }
  .py-2 { padding-top: 8px; padding-bottom: 8px; }
  .py-4 { padding-top: 16px; padding-bottom: 16px; }

  .pl-2 { margin-left: 8px; }
  .pl-4 { margin-left: 16px; }
  .pl-8 { margin-left: 32px; }
  .pl-12 { margin-left: 48px; }

  .pr-2 { padding-right: 8px; }
  .pr-4 { padding-right: 16px; }

  .pt-2 { padding-top: 8px; }
  .pt-4 { padding-top: 16px; }
  .pt-8 { padding-top: 32px; }
  .pt-12 { padding-top: 48px; }
  .pt-16 { padding-top: 64px; }
  .pt-20 { padding-top: 80px; }
  .pt-24 { padding-top: 96px; }
  .pt-32 { padding-top: 128px; }
  .pt-48 { padding-top: 192px; }

  .pb-2 { padding-bottom: 8px; }
  .pb-4 { padding-bottom: 16px; }
  .pb-8 { padding-bottom: 32px; }
  .pb-12 { padding-bottom: 48px; }
  .pb-16 { padding-bottom: 64px; }
  .pb-20 { padding-bottom: 80px; }
  .pb-24 { padding-bottom: 96px; }
  .pb-32 { padding-bottom: 128px; }

  /* Margin */
  .m-0 { margin: 0px; }
  .mb-1 { margin-bottom: 4px; }
  .mb-2 { margin-bottom: 8px; }
  .mb-4 { margin-bottom: 16px; }
  .mb-8 { margin-bottom: 32px; }
  .mb-12 { margin-bottom: 48px; }
  .mb-16 { margin-bottom: 64px; }

  .mt-1 { margin-top: 4px; }
  .mt-2 { margin-top: 8px; }
  .mt-4 { margin-top: 16px; }
  .mt-8 { margin-top: 32px; }
  .mt-12 { margin-top: 48px; }

  .ml-2 { margin-left: 8px; }
  .ml-4 { margin-left: 16px; }
  .ml-8 { margin-left: 32px; }

  .mr-2 { margin-right: 8px; }
  .mr-4 { margin-right: 16px; }

  .border-none { border: none !important; }
  .table-fixed { table-layout: fixed; }
  .align-top { vertical-align: top; }
  .align-bottom { vertical-align: bottom; }
  
  .space-y-0_5 > * + * { margin-top: 2px; }
  .space-y-1 > * + * { margin-top: 4px; }
  .space-y-1_5 > * + * { margin-top: 6px; }
  .space-y-2 > * + * { margin-top: 8px; }
  .space-y-3 > * + * { margin-top: 12px; }
  .space-y-4 > * + * { margin-top: 16px; }
  .space-y-6 > * + * { margin-top: 24px; }
  
  .grid { display: table; width: 100%; border-collapse: separate; table-layout: fixed; }
  .grid-cols-2 > div { display: table-cell; width: 50%; vertical-align: top; }
  .grid-cols-3 > div { display: table-cell; width: 33.33%; text-align: center; vertical-align: top; }
  
  /* Flex to table where needed */
  .flex.justify-between.items-start { display: table; width: 100%; }
  .flex.justify-between.items-start > div:first-child { display: table-cell; text-align: left; vertical-align: top; }
  .flex.justify-between.items-start > div:last-child { display: table-cell; text-align: right; vertical-align: top; }
  
  .flex.flex-col.justify-between > div:last-child {
    margin-top: 50px;
  }
  
  .text-_10px_ { font-size: 10px; }
  .text-_11px_ { font-size: 11px; }
  .text-_12px_ { font-size: 12px; }
  .text-_13px_ { font-size: 13px; }
  .text-_14px_ { font-size: 14px; }
  .text-_15px_ { font-size: 15px; }
  
  /* Fallback for table layouts */
  .grid-cols-12 > div { display: table-cell; vertical-align: middle; }
  .col-span-4 { width: 33%; padding: 4px; border: none; }
  .col-span-8 { width: 66%; padding: 4px; border: none; }
  .col-span-7 { width: 58%; padding: 4px; border: none; }
  .col-span-5 { width: 42%; padding: 4px; border: none; }
  .col-span-1 { width: 8.33%; padding: 4px; border: none; }
  .border-r { border-right: 1px solid black; }
  .border-t { border-top: 1px solid black; }
  .border-t-0 { border-top: 0px !important; }
  .border-b-0 { border-bottom: 0px !important; }
  
  .w-3 { width: 12px; display: inline-block; }
  .h-3 { height: 12px; }
  .w-8 { width: 32px; }
  .w-32 { width: 128px; }
  .w-40 { width: 160px; }
  
  .align-middle { vertical-align: middle; }
  .whitespace-pre-wrap { white-space: pre-wrap; }
  .whitespace-nowrap { white-space: nowrap; }
  .flex-1 { flex: 1 1 0%; }
  ol, ul { margin-left: 20px; }
</style>
</head>
<body>
<div class="WordSection1">
`;
      const footer = "</div></body></html>";
      const sourceHTML = header + htmlContent + footer;
      
      // Use Blob to handle large HTML and Unicode better
      const blob = new Blob(['\ufeff', sourceHTML], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = `Ho_So_Nghiem_Thu_${start}_${end}.doc`;
      fileDownload.click();
      document.body.removeChild(fileDownload);
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const proceedPrintList = () => {
    if (selectedExportIds.length === 0) {
      alert("Vui lòng chọn ít nhất một hồ sơ để xuất danh mục.");
      return;
    }
    setIsExportListModalOpen(false);
    flushSync(() => {
      setPrintType("list");
      setPrintRange(null); // We use selectedExportIds instead of printRange for list
    });
    setTimeout(() => handlePrint(), 1000);
  };

  const handlePrintNTVL = (id: string) => {
    console.log("handlePrintNTVL:", id);
    flushSync(() => {
      setPrintType("ntvl");
      setNtvlRowId(id);
    });
    setTimeout(() => handlePrint(), 1000);
  };

  const handlePreviewForm = (id: string, type: "docs" | "ntvl") => {
    setPreviewRowId(id);
    setPreviewType(type);
    setIsPreviewOpen(true);
    setPreviewZoom(0.8); // Default zoom to fit better
  };

  const PrintRangeModal = () => {
    if (!isPrintRangeModalOpen) return null;

    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="p-6 border-b flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 text-purple-600 rounded-xl">
                <Printer size={20} />
              </div>
              <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Thiết lập dải in</h3>
            </div>
            <button onClick={() => setIsPrintRangeModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
              <X size={20} className="text-slate-400" />
            </button>
          </div>
          
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Dòng bắt đầu (STT)</label>
                <input 
                  type="number"
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm font-bold text-slate-700 transition-all"
                  value={printStartNum}
                  onChange={e => setPrintStartNum(e.target.value)}
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Dòng kết thúc (STT)</label>
                <input 
                  type="number"
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 text-sm font-bold text-slate-700 transition-all"
                  value={printEndNum}
                  onChange={e => setPrintEndNum(e.target.value)}
                  placeholder={data.length.toString()}
                />
              </div>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex gap-3">
              <div className="p-2 bg-white rounded-lg shadow-sm shrink-0 h-fit">
                <Info size={16} className="text-blue-500" />
              </div>
              <div className="text-xs text-blue-700 leading-relaxed">
                Hệ thống sẽ xuất hồ sơ nghiệm thu cho các dòng từ <span className="font-bold">{printStartNum || 1}</span> đến <span className="font-bold">{printEndNum || data.length}</span>. Tổng cộng <span className="font-bold">{Math.max(0, (parseInt(printEndNum || data.length.toString()) - parseInt(printStartNum || "1") + 1))}</span> hồ sơ sẽ được tạo.
              </div>
            </div>
          </div>

          <div className="p-6 bg-slate-50/50 border-t flex justify-end gap-3 flex-wrap">
            <button 
              onClick={() => setIsPrintRangeModalOpen(false)} 
              className="px-6 py-3 rounded-2xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
            >
              Hủy bỏ
            </button>
            <button 
              onClick={handleExportWordRange}
              className="px-6 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-600/20 transition-all uppercase text-[10px] tracking-widest flex items-center gap-2"
            >
              <Download size={16} /> Xuất Word (Doc)
            </button>
            <button 
              onClick={handlePrintRange}
              className="px-8 py-3 bg-purple-600 text-white rounded-2xl font-bold hover:bg-purple-700 shadow-lg shadow-purple-600/20 transition-all uppercase text-[10px] tracking-widest flex items-center gap-2"
            >
              <Printer size={16} /> In PDF
            </button>
          </div>
        </div>
      </div>
    );
  };

  const ExportListModal = () => {
    if (!isExportListModalOpen) return null;

    const toggleSelectAll = () => {
      if (selectedExportIds.length === data.length) {
        setSelectedExportIds([]);
      } else {
        setSelectedExportIds(data.map(r => r.id!));
      }
    };

    const toggleSelectRow = (id: string) => {
      setSelectedExportIds(prev => 
        prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
      );
    };

    return (
      <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-gray-200 overflow-hidden">
          <div className="p-5 border-b flex justify-between items-center bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-100 text-green-600 rounded-lg">
                <Download size={24} />
              </div>
              <div>
                <h3 className="font-bold text-xl text-gray-800">Chọn Hồ Sơ Xuất Danh Mục</h3>
                <p className="text-xs text-gray-500 font-medium">Chọn các hồ sơ bạn muốn đưa vào danh mục xuất PDF</p>
              </div>
            </div>
            <button 
              onClick={() => setIsExportListModalOpen(false)}
              className="p-2 hover:bg-gray-200 rounded-full transition-all active:scale-90 text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>
          
          <div className="flex-1 overflow-auto p-4">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-100 text-gray-600 uppercase text-[10px] font-bold tracking-wider sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="p-3 border text-center w-12">
                    <input 
                      type="checkbox" 
                      checked={selectedExportIds.length === data.length && data.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                    />
                  </th>
                  <th className="p-3 border w-12 text-center">STT</th>
                  <th className="p-3 border w-28">Mã Hạng Mục</th>
                  <th className="p-3 border w-28">Mã Phân Khu</th>
                  <th className="p-3 border w-28">Phân Khu Phụ</th>
                  <th className="p-3 border w-32">Số Hiệu HS</th>
                  <th className="p-3 border">Ngày NT</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map((row, idx) => (
                  <tr 
                    key={row.id || `export-row-${idx}`} 
                    className={cn(
                      "hover:bg-blue-50/30 transition-colors cursor-pointer",
                      selectedExportIds.includes(row.id!) && "bg-blue-50/50"
                    )}
                    onClick={() => toggleSelectRow(row.id!)}
                  >
                    <td className="p-2 border text-center" onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        checked={selectedExportIds.includes(row.id!)}
                        onChange={() => toggleSelectRow(row.id!)}
                        className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>
                    <td className="p-2 border text-center font-mono text-gray-400">{idx + 1}</td>
                    <td className="p-2 border font-medium">{row.itemCode}</td>
                    <td className="p-2 border">{row.zoneCode}</td>
                    <td className="p-2 border">{row.subZone || ''}</td>
                    <td className="p-2 border">{row.docNumber}</td>
                    <td className="p-2 border">{row.inspectionDate ? format(new Date(row.inspectionDate), "dd/MM/yyyy") : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="p-4 border-t bg-gray-50 flex justify-between items-center">
            <div className="text-sm text-gray-600 font-medium">
              Đã chọn: <span className="text-blue-600 font-bold">{selectedExportIds.length}</span> / {data.length} hồ sơ
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => setIsExportListModalOpen(false)}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-all"
              >
                Hủy
              </button>
              <button 
                onClick={proceedPrintList}
                disabled={selectedExportIds.length === 0}
                className={cn(
                  "px-6 py-2 bg-blue-600 text-white rounded-lg font-bold flex items-center gap-2 shadow-md transition-all",
                  selectedExportIds.length === 0 ? "opacity-50 cursor-not-allowed" : "hover:bg-blue-700"
                )}
              >
                <Download size={18} />
                Tiến hành
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const BrandModal = () => {
    if (!isBrandModalOpen) return null;
    const currentItem = pendingExtractedData[currentProcessingIdx];
    if (!currentItem) return null;

    return (
      <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-300">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="p-6 border-b flex items-center gap-4 bg-slate-50">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
              <Tag size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-800">Nhập Nhãn Hiệu</h3>
              <p className="text-xs text-slate-500">Ảnh {currentItem.idx + 1} - AI không tìm thấy nhãn hiệu</p>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Nhãn hiệu chung cho các vật tư trong ảnh này</label>
              <input 
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none font-medium text-slate-700"
                placeholder="VD: Hòa Phát, Hoa Sen, Tiền Phong..."
                value={currentBrandInput}
                onChange={e => setCurrentBrandInput(e.target.value)}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    processExtractedData(pendingExtractedData, currentProcessingIdx, currentBrandInput);
                  }
                }}
              />
            </div>
            <p className="text-[11px] text-slate-400 italic">* Để trống nếu bạn muốn tự điền sau trong bảng dữ liệu.</p>
          </div>
          <div className="p-6 bg-slate-50 flex gap-3">
            <button 
              onClick={() => {
                setIsBrandModalOpen(false);
                setIsUploadingImages(false);
                setUploadingFiles([]);
              }}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-all"
            >
              Hủy bỏ
            </button>
            <button 
              onClick={() => processExtractedData(pendingExtractedData, currentProcessingIdx, currentBrandInput)}
              className="flex-[2] py-3 px-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
            >
              Tiếp tục
            </button>
          </div>
        </div>
      </div>
    );
  };

  const FormPreviewModal = () => {
    if (!isPreviewOpen || !previewRowId) return null;
    const row = data.find(r => r.id === previewRowId);
    if (!row) return null;

    const itemMap = mappings.find(m => m.type === "item" && m.code === row.itemCode && (selectedModule === "material" ? m.module === "material" : (m.module === "work" || !m.module)));
    const zoneMap = mappings.find(m => m.type === "zone" && m.code === row.zoneCode && (selectedModule === "material" ? m.module === "material" : (m.module === "work" || !m.module)));
    const checklist = checklists[sanitizeId(row.itemCode)];

    return (
      <div className="fixed inset-0 bg-slate-900/80 z-[70] flex flex-col backdrop-blur-md animate-in fade-in duration-300">
        <div className="p-4 bg-white/10 border-b border-white/10 flex justify-between items-center px-8">
          <div className="flex items-center gap-4 text-white">
            <div className="p-2 bg-blue-500 rounded-xl">
              <Eye size={20} />
            </div>
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wider">Xem Trước Hồ Sơ</h3>
              <p className="text-[10px] opacity-60 uppercase tracking-widest">{row.docNumber || "Chưa có số hiệu"}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-white/10 rounded-xl p-1 mr-4">
              <button 
                onClick={() => setChecklistColumns(2)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                  checklistColumns === 2 ? "bg-white text-blue-600 shadow-sm" : "text-white hover:bg-white/10"
                )}
              >
                2 Cột
              </button>
              <button 
                onClick={() => setChecklistColumns(3)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                  checklistColumns === 3 ? "bg-white text-blue-600 shadow-sm" : "text-white hover:bg-white/10"
                )}
              >
                3 Cột
              </button>
            </div>
            <button
              onClick={() => handleToggleAutoTickPass(!autoTickPass)}
              className={cn(
                "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all mr-4",
                autoTickPass 
                  ? "bg-emerald-500 text-white shadow-sm" 
                  : "bg-white/10 text-white hover:bg-white/20"
              )}
              title="Tự động Tick 'Đạt' Checklist"
            >
              <CheckSquare size={14} />
              Tick Đạt
            </button>
            <div className="flex items-center gap-2 bg-white/10 rounded-xl p-1">
              <button 
                onClick={() => setPreviewZoom(prev => Math.max(0.3, prev - 0.1))}
                className="p-2 hover:bg-white/10 rounded-lg text-white transition-all"
              >
                <ZoomOut size={18} />
              </button>
              <span className="text-white text-xs font-bold w-12 text-center">{Math.round(previewZoom * 100)}%</span>
              <button 
                onClick={() => setPreviewZoom(prev => Math.min(2, prev + 0.1))}
                className="p-2 hover:bg-white/10 rounded-lg text-white transition-all"
              >
                <ZoomIn size={18} />
              </button>
              <button 
                onClick={() => setPreviewZoom(0.8)}
                className="p-2 hover:bg-white/10 rounded-lg text-white transition-all border-l border-white/10 ml-1"
                title="Reset Zoom"
              >
                <Maximize2 size={18} />
              </button>
            </div>
            <button 
              onClick={() => setIsPreviewOpen(false)}
              className="p-2 hover:bg-red-500 rounded-xl text-white transition-all active:scale-90"
            >
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="flex-1 overflow-auto p-8 flex justify-center items-start bg-slate-800/50">
          <div 
            className="bg-white shadow-2xl origin-top transition-transform duration-200"
            style={{ 
              transform: `scale(${previewZoom})`,
              width: '210mm', // A4 width
              minHeight: '297mm' // A4 height
            }}
          >
            <div className="p-0 m-0 text-black font-serif">
              {previewType === "ntvl" ? (
                <NTVLTemplate 
                  projectInfo={projectInfo!} 
                  row={row} 
                  itemMap={itemMap} 
                  zoneMap={zoneMap} 
                  checklist={checklist}
                  autoTickPass={autoTickPass}
                  resultColumns={checklistColumns}
                />
              ) : (
                <div className="space-y-0">
                  <div className="break-after-page">
                    <RequestForm 
                      projectInfo={projectInfo!} 
                      row={row} 
                      itemMap={itemMap} 
                      zoneMap={zoneMap} 
                    />
                  </div>
                  <div className="break-after-page">
                    {projectInfo!.inspectionMinutesLayout === 'v2' ? (
                      <InspectionMinutesV2 
                        projectInfo={projectInfo!} 
                        row={row} 
                        itemMap={itemMap} 
                        zoneMap={zoneMap} 
                      />
                    ) : (
                      <InspectionMinutes 
                        projectInfo={projectInfo!} 
                        row={row} 
                        itemMap={itemMap} 
                        zoneMap={zoneMap} 
                      />
                    )}
                  </div>
                  <div className="break-after-page">
                    <ChecklistForm 
                      projectInfo={projectInfo!}
                      row={row} 
                      itemMap={itemMap} 
                      zoneMap={zoneMap}
                      checklist={checklist} 
                      autoTickPass={autoTickPass}
                      resultColumns={checklistColumns}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const FullViewModal = () => {
    if (!isFullViewOpen) return null;

    return (
      <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
        <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-7xl max-h-[90vh] flex flex-col border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-300">
          <div className="p-8 border-b flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-4">
              <div className="p-3 text-primary rounded-2xl" style={{ background: 'var(--theme-gradient)' }}>
                <TableIcon size={28} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-slate-800 uppercase tracking-tight">Bảng Dữ Liệu Chi Tiết</h3>
                <p className="text-xs text-slate-400 font-medium mt-1 uppercase tracking-widest">Hiển thị đầy đủ thông tin hồ sơ {selectedModule === "work" ? "nghiệm thu công việc" : "nghiệm thu vật liệu"}</p>
              </div>
            </div>
            <button 
              onClick={() => setIsFullViewOpen(false)}
              className="p-2 hover:bg-slate-100 rounded-full transition-all active:scale-90 text-slate-400 hover:text-slate-600"
            >
              <X size={28} />
            </button>
          </div>
          <div className="flex-1 overflow-auto p-8">
            <div className="rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-50 z-10">
                  <tr className="text-slate-400 uppercase text-[10px] font-bold tracking-widest border-b">
                    <th className="p-4 border-r text-center w-16">STT</th>
                    <th className="p-4 border-r text-left w-32">{selectedModule === "work" ? "Mã Công Tác" : "Mã Vật Tư"}</th>
                    {selectedModule === "material" && <th className="p-4 border-r text-left w-48">Tên Vật Tư (Tùy chỉnh)</th>}
                    <th className="p-4 border-r text-left">Tên {selectedModule === "work" ? "Công Tác" : "Vật Tư"}</th>
                    {selectedModule === "work" && (
                      <>
                        <th className="p-4 border-r text-left w-24">Mã Phân Khu</th>
                        <th className="p-4 border-r text-left w-32">Tên Phân Khu</th>
                        <th className="p-4 border-r text-left w-24">PK Phụ</th>
                      </>
                    )}
                    <th className="p-4 border-r text-left w-40">Số Hiệu HS</th>
                    <th className="p-4 border-r text-center w-32">Giờ NT</th>
                    <th className="p-4 border-r text-center w-32">Ngày NT</th>
                    {selectedModule === "work" && <th className="p-4 border-r text-left">Bản Vẽ</th>}
                    <th className="p-4 text-center w-32">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.map((row, index) => {
                    const itemMap = mappings.find(m => m.type === 'item' && m.code === row.itemCode);
                    const zoneMap = mappings.find(m => m.type === 'zone' && m.code === row.zoneCode);
                    return (
                      <tr key={row.id || `full-row-${index}`} className="hover:bg-primary/[0.02] transition-colors">
                        <td className="p-4 border-r text-center text-slate-300 font-bold">{index + 1}</td>
                        <td className="p-4 border-r text-primary font-bold">{row.itemCode}</td>
                        {selectedModule === "material" && <td className="p-4 border-r font-bold text-amber-600">{row.customMaterialName || '---'}</td>}
                        <td className="p-4 border-r font-medium text-slate-700">{itemMap?.name || '---'}</td>
                        {selectedModule === "work" && (
                          <>
                            <td className="p-4 border-r text-indigo-600 font-bold">{row.zoneCode}</td>
                            <td className="p-4 border-r font-medium text-slate-700">{zoneMap?.name || '---'}</td>
                            <td className="p-4 border-r font-medium text-slate-500">{row.subZone || '---'}</td>
                          </>
                        )}
                        <td className="p-4 border-r font-bold text-slate-800">{row.docNumber}</td>
                        <td className="p-4 border-r text-center text-slate-500 font-medium">{row.inspectionTime || '---'} - {row.endTime || '---'}</td>
                        <td className="p-4 border-r text-center text-slate-500 font-medium">{row.inspectionDate}</td>
                        {selectedModule === "work" && <td className="p-4 border-r text-slate-600">{row.drawingCode || '---'}</td>}
                        <td className="p-4 text-center">
                          <span className={cn(
                            "px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-sm",
                            row.status === 'Đã duyệt' ? "bg-emerald-50 text-emerald-600" :
                            row.status === 'Chờ duyệt' ? "bg-amber-50 text-amber-600" :
                            row.status === 'Từ chối' ? "bg-red-50 text-red-600" :
                            "bg-slate-50 text-slate-400"
                          )}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const handleIntroFinish = React.useCallback(() => {
    setShowIntro(false);
  }, []);

  if (loading) return (
    <div className="h-screen w-full flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-6 animate-in fade-in duration-700">
        <div className="relative">
          <div className="w-24 h-24 border-4 border-primary/10 border-t-primary rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Database className="text-primary" size={32} />
          </div>
        </div>
        <div className="text-center space-y-2">
          <p className="text-xl font-bold text-primary tracking-tighter uppercase">NEWTECONS</p>
          <p className="text-xs text-slate-400 font-bold uppercase tracking-[0.3em] animate-pulse">Đang tải hệ thống...</p>
        </div>
      </div>
    </div>
  );

  if (!user) return (
    <div className="h-screen w-full flex items-center justify-center bg-[#0a4da2] relative overflow-hidden font-sans">
      {/* Geometric Background Elements */}
      <div className="absolute inset-0 z-0">
        <div 
          className="absolute top-0 left-0 w-full h-full opacity-20"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25' viewBox='0 0 1600 800'%3E%3Cpath fill='%23ffffff' d='M0 0l800 400L0 800z'/%3E%3Cpath fill='%23ffffff' d='M1600 0L800 400l800 400z'/%3E%3C/svg%3E")`,
            backgroundSize: 'cover'
          }}
        />
        <div className="absolute -top-1/4 -left-1/4 w-full h-full bg-gradient-to-br from-blue-400/20 to-transparent rounded-full blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-full h-full bg-gradient-to-tl from-blue-900/40 to-transparent rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="max-w-5xl w-full mx-6 grid md:grid-cols-2 bg-white/5 backdrop-blur-xl rounded-[2.5rem] shadow-[0_32px_64px_-12px_rgba(0,0,0,0.5)] border border-white/10 overflow-hidden relative z-10"
      >
        {/* Left Side: Branding */}
        <div className="p-12 md:p-20 flex flex-col justify-center items-center md:items-start space-y-8 relative">
          <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent pointer-events-none" />
          
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="relative z-10"
          >
            {globalSettings.logoUrl ? (
              <img 
                src={globalSettings.logoUrl} 
                className="h-24 md:h-32 w-auto object-contain drop-shadow-2xl" 
                style={{ filter: 'brightness(0) invert(1)' }}
                referrerPolicy="no-referrer" 
                alt="Logo"
              />
            ) : (
              <h1 className="text-5xl font-black text-white tracking-tighter uppercase drop-shadow-lg">
                NEWTECONS
              </h1>
            )}
          </motion.div>

          <div className="space-y-4 relative z-10 text-center md:text-left">
            <div className="h-1.5 w-20 bg-blue-400 rounded-full shadow-[0_0_15px_rgba(96,165,250,0.5)]" />
            <h2 className="text-2xl md:text-3xl font-light text-blue-50/90 leading-tight">
              Hệ Thống Quản Lý <br />
              <span className="font-bold text-white">Hồ Sơ Chất Lượng</span>
            </h2>
          </div>
        </div>

        {/* Vertical Divider (Desktop) */}
        <div className="hidden md:block absolute left-1/2 top-1/4 bottom-1/4 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent" />

        {/* Right Side: Login Action */}
        <div className="p-12 md:p-20 bg-white/10 flex flex-col justify-center items-center space-y-12">
          <div className="flex flex-col items-center space-y-6">
            <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center border border-white/20 shadow-inner group transition-all duration-500 hover:bg-white/20">
              <Users className="text-white group-hover:scale-110 transition-transform" size={48} strokeWidth={1.5} />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-white text-xl font-semibold">Chào mừng trở lại</h3>
              <p className="text-blue-100/50 text-sm">Vui lòng đăng nhập để tiếp tục</p>
            </div>
          </div>

          <button 
            onClick={loginWithGoogle}
            className="w-full max-w-sm bg-white text-[#0a4da2] py-5 rounded-2xl font-bold hover:bg-blue-50 transition-all active:scale-[0.98] shadow-[0_20px_40px_-10px_rgba(0,0,0,0.3)] flex items-center justify-center gap-4 group overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <img 
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
              className="w-6 h-6" 
              alt="Google"
            />
            <span className="uppercase tracking-widest text-sm">Đăng nhập với Google</span>
          </button>

          <div className="pt-8 text-center">
            <p className="text-[10px] text-white/30 uppercase tracking-[0.5em] font-bold">
              © 2024 Newtecons Quality Management
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );

  return (
    <>
      <GooeyFilter />
      <AnimatePresence>
        {showIntro && (
          <Intro 
            onFinish={handleIntroFinish} 
            logoUrl={globalSettings.logoUrl} 
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!showIntro && (
          !selectedProjectId ? (
            <HierarchyGrid 
              key="projects"
              type="project"
              items={projects}
              onSelect={handleSelectProject}
              onCreate={handleCreateProject}
              onUpdate={handleUpdateProject}
              onDelete={handleDeleteProject}
              onReorder={handleReorderProjects}
              onJoinProject={handleJoinProject}
              user={user}
              onLogout={logout}
              globalSettings={globalSettings}
              onUpdateGlobalSettings={handleUpdateGlobalSettings}
            />
          ) : !selectedPackageId ? (
            <HierarchyGrid 
              key="packages"
              type="package"
              items={packages}
              onSelect={handleSelectPackage}
              onCreate={(name) => handleCreatePackage(selectedProjectId, name)}
              onUpdate={handleUpdatePackage}
              onDelete={handleDeletePackage}
              onReorder={handleReorderPackages}
              onBack={() => setSelectedProjectId(null)}
              user={user}
              onLogout={logout}
              globalSettings={globalSettings}
              onUpdateGlobalSettings={handleUpdateGlobalSettings}
              parentName={projects.find(p => p.id === selectedProjectId)?.name}
            />
          ) : !selectedItemId ? (
            <HierarchyGrid 
              key="items"
              type="item"
              items={constructionItems}
              onSelect={(id) => { setSelectedItemId(id); setSelectedModule(null); }}
              onCreate={(name) => handleCreateItem(selectedPackageId, name)}
              onUpdate={handleUpdateItem}
              onDelete={handleDeleteItem}
              onReorder={handleReorderItems}
              onBack={() => setSelectedPackageId(null)}
              user={user}
              onLogout={logout}
              globalSettings={globalSettings}
              onUpdateGlobalSettings={handleUpdateGlobalSettings}
              parentName={packages.find(p => p.id === selectedPackageId)?.name}
            />
          ) : (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="h-screen bg-gray-50 flex overflow-hidden relative"
              style={{ 
                '--theme-color': globalSettings.gradientColor1 || globalSettings.primaryColor || '#1e3a8a',
                '--theme-gradient': getGradientString(globalSettings)
              } as React.CSSProperties}
            >
          {/* Global Background */}
          {globalSettings.backgroundImageUrl && (
            <div 
              className="fixed inset-0 z-0 pointer-events-none"
              style={{ 
                backgroundImage: `url(${globalSettings.backgroundImageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                opacity: globalSettings.backgroundOpacity ?? 0.1
              }}
            />
          )}

          {/* Sidebar */}
          {!isMobile && (
            <Sidebar 
              projects={projects}
              packages={packages}
              constructionItems={constructionItems}
              selectedProjectId={selectedProjectId}
              selectedPackageId={selectedPackageId}
              selectedItemId={selectedItemId}
              onSelectProject={handleSelectProject}
              onSelectPackage={handleSelectPackage}
              onSelectItem={(id) => {
                setSelectedItemId(id);
                setSelectedModule(null); // Reset module when item changes
              }}
              onCreateProject={handleCreateProject}
              onCreatePackage={handleCreatePackage}
              onCreateItem={handleCreateItem}
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            />
          )}

          <div className={cn("flex-1 flex flex-col overflow-hidden transition-all duration-300", isSidebarCollapsed || isMobile ? "ml-0" : "ml-0")}>
            {/* Header */}
            <header className={cn(
              "sticky top-0 z-50 flex justify-between items-center transition-all duration-500 overflow-hidden shrink-0",
              isMobile ? "px-4 py-2" : "px-10 py-5"
            )}
            >
              {/* Gradient Background Layer */}
              <div 
                className="absolute inset-0 transition-opacity duration-500 z-[-1]"
                style={{ 
                  background: 'var(--theme-gradient)',
                  opacity: (!selectedModule || activeTab === "project") ? 1 : 0 
                }}
              />
              {/* Glass Background Layer */}
              <div 
                className="absolute inset-0 transition-opacity duration-500 z-[-1] bg-white/20 backdrop-blur-md"
                style={{ 
                  opacity: (selectedModule && activeTab !== "project") ? 1 : 0 
                }}
              />

              {/* Left: Menu & Back Button */}
              <div className={cn("flex-1 flex items-center gap-2 transition-all", (selectedModule && activeTab !== "project") ? "text-slate-800" : "text-white")}>
                <button 
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className={cn(
                    "p-3 rounded-2xl transition-all",
                    (selectedModule && activeTab !== "project") ? "hover:bg-black/5" : "hover:bg-white/10"
                  )}
                  title={isSidebarCollapsed ? "Mở menu" : "Đóng menu"}
                >
                  <Menu size={20} />
                </button>
                <button 
                  onClick={() => {
                    if (selectedModule) {
                      setSelectedModule(null);
                    } else {
                      setSelectedItemId(null);
                    }
                  }}
                  className={cn(
                    "flex items-center gap-3 px-6 py-3 rounded-2xl transition-all group",
                    (selectedModule && activeTab !== "project") ? "hover:bg-black/5" : "hover:bg-white/10"
                  )}
                  title="Quay lại"
                >
                  <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
                  <span className="text-[11px] font-black uppercase tracking-widest hidden sm:block">Quay lại</span>
                </button>
              </div>

          {/* Center: Logo */}
          <div className="flex-none flex flex-col items-center mx-4">
            <div className="flex items-center gap-3">
              {globalSettings.logoUrl && (
                <img 
                  src={globalSettings.logoUrl} 
                  className={cn("h-12 w-auto object-contain transition-all duration-500", (!selectedModule || activeTab === "project") && "brightness-0 invert")} 
                  referrerPolicy="no-referrer" 
                />
              )}
            </div>
          </div>

          {/* Right: User Info */}
          <div className={cn("flex-1 flex items-center gap-4 justify-end transition-all", (selectedModule && activeTab !== "project") ? "text-slate-800" : "text-white")}>
            <div className="text-right hidden lg:block space-y-0.5">
              <p className="text-[11px] font-black tracking-tight">{user.displayName}</p>
              <p className={cn("text-[9px] font-bold uppercase tracking-widest", (selectedModule && activeTab !== "project") ? "opacity-60" : "opacity-80")}>{user.email}</p>
            </div>
            <button 
              onClick={logout}
              className={cn(
                "p-3 rounded-2xl transition-all active:scale-90",
                (selectedModule && activeTab !== "project") ? "hover:bg-black/5" : "hover:bg-white/10"
              )}
              title="Đăng xuất"
            >
              <LogOut size={22} />
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col overflow-hidden relative bg-gray-50/50">
          <AnimatePresence mode="wait" initial={false}>
            {selectedItemId ? (
              !selectedModule ? (
                <motion.div 
                  key="module-selection"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                  className="flex-1 flex items-center justify-center p-8 w-full h-full"
                >
                  <div className="max-w-5xl w-full grid grid-cols-1 md:grid-cols-3 gap-8">
                    <motion.button 
                      whileHover={{ y: -4 }}
                      onClick={() => { setSelectedModule("work"); setActiveTab("project"); }}
                    className="group bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col items-center text-center space-y-6 transition-all hover:shadow-2xl hover:border-primary/20"
                  >
                    <div className="w-24 h-24 bg-slate-50 text-slate-600 rounded-[2rem] flex items-center justify-center group-hover:bg-slate-600 group-hover:text-white transition-all duration-500 shadow-inner">
                      <Settings size={48} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Thông tin chung</h3>
                      <p className="text-sm text-slate-400 font-medium">Cài đặt thông tin dự án, người ký và logo cho riêng hạng mục này.</p>
                    </div>
                    <div className="px-6 py-3 bg-slate-50 rounded-xl text-xs font-bold text-slate-400 uppercase tracking-widest group-hover:bg-slate-600 group-hover:text-white transition-all">
                      Thiết lập ngay
                    </div>
                  </motion.button>

                    <motion.button 
                      whileHover={{ y: -4 }}
                      onClick={() => { setSelectedModule("work"); setActiveTab("dashboard"); }}
                      className="group bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col items-center text-center space-y-6 transition-all hover:shadow-2xl hover:border-primary/20"
                    >
                    <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[2rem] flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all duration-500 shadow-inner">
                      <ClipboardCheck size={48} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Nghiệm thu công việc</h3>
                      <p className="text-sm text-slate-400 font-medium">Quản lý hồ sơ, biên bản và checklist nghiệm thu công việc thi công tại hiện trường.</p>
                    </div>
                    <div className="px-6 py-3 bg-slate-50 rounded-xl text-xs font-bold text-slate-400 uppercase tracking-widest group-hover:bg-blue-50 group-hover:text-blue-600 transition-all">
                      Truy cập hệ thống
                    </div>
                  </motion.button>

                    <motion.button 
                      whileHover={{ y: -4 }}
                      onClick={() => { setSelectedModule("material"); setActiveTab("dashboard"); }}
                      className="group bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100 flex flex-col items-center text-center space-y-6 transition-all hover:shadow-2xl hover:border-primary/20"
                    >
                    <div className="w-24 h-24 bg-amber-50 text-amber-600 rounded-[2rem] flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-all duration-500 shadow-inner">
                      <PackageIcon size={48} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Nghiệm thu vật liệu</h3>
                      <p className="text-sm text-slate-400 font-medium">Quản lý hồ sơ đầu vào, chứng chỉ chất lượng và biên bản nghiệm thu vật liệu, thiết bị.</p>
                    </div>
                    <div className="px-6 py-3 bg-slate-50 rounded-xl text-xs font-bold text-slate-400 uppercase tracking-widest group-hover:bg-amber-50 group-hover:text-amber-600 transition-all">
                      Truy cập hệ thống
                    </div>
                  </motion.button>
                </div>
              </motion.div>
            ) : selectedModule === "work" ? (
              <motion.div 
                key="work-module-container"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                {/* Navigation */}
                <nav className="shadow-lg z-40 relative border-b border-white/10 overflow-x-auto hide-scrollbar" style={{ background: 'var(--theme-gradient)' }}>
                  <div className={cn("flex relative min-w-max", isMobile ? "px-2 gap-2" : "px-8 gap-8")}>
                    {/* Gooey Background Layer */}
                    <div className={cn("absolute inset-0 pointer-events-none flex", isMobile ? "px-2 gap-2" : "px-8 gap-8")} style={{ filter: 'url(#goo)' }}>
                      {[
                        { id: "project", label: "THÔNG TIN CHUNG", icon: Settings },
                        { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
                        { id: "data", label: "BẢNG DATA", icon: TableIcon },
                        { id: "mapping", label: "CHI TIẾT HẠNG MỤC", icon: Database },
                      ].map((tab) => (
                        <div key={tab.id} className={cn(
                          "relative flex items-center justify-center uppercase tracking-widest",
                          isMobile ? "py-2 px-4 flex-col gap-1 text-[8px]" : "py-5 flex-1 flex-row gap-2 text-[10px] font-black"
                        )}>
                          {/* Invisible content to force exact same size */}
                          <tab.icon size={isMobile ? 16 : 14} className="opacity-0" /> 
                          <span className={cn("whitespace-nowrap opacity-0", isMobile ? "font-bold" : "font-black")}>{tab.label}</span>
                          
                          {activeTab === tab.id && (
                            <motion.div
                              layoutId="gooey-pill-work"
                              className={cn("absolute bg-white rounded-2xl shadow-sm", isMobile ? "-inset-x-1 inset-y-0" : "inset-y-2.5 -inset-x-2")}
                              transition={{
                                type: "spring",
                                stiffness: 140,
                                damping: 18,
                                mass: 1
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    {[
                      { id: "project", label: "THÔNG TIN CHUNG", icon: Settings },
                      { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
                      { id: "data", label: "BẢNG DATA", icon: TableIcon },
                      { id: "mapping", label: "CHI TIẾT HẠNG MỤC", icon: Database },
                    ].map((tab) => (
                      <button 
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={cn(
                          "relative transition-all flex items-center justify-center uppercase tracking-widest z-10",
                          isMobile ? "py-2 px-4 flex-col gap-1 text-[8px]" : "py-5 flex-1 flex-row gap-2 text-[10px] font-black",
                          activeTab === tab.id ? "text-slate-900" : "text-white/60 hover:text-white"
                        )}
                      >
                        <tab.icon size={isMobile ? 16 : 14} /> 
                        <span className={cn("whitespace-nowrap", isMobile ? "font-bold" : "font-black")}>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </nav>

            {/* Main Content */}
            <main className={cn("flex-1 overflow-y-auto relative bg-gray-50/50", isMobile ? "p-2" : "p-6")}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="h-full w-full"
                >
                  {activeTab === "dashboard" && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
                        <h2 className="text-base sm:text-lg font-bold text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis min-w-0">Dashboard</h2>
                        <select 
                          value={selectedTableId || ""} 
                          onChange={(e) => setSelectedTableId(e.target.value)}
                          className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-primary focus:border-primary block p-2.5 shrink-0 max-w-[150px] sm:max-w-none"
                        >
                          <option value="">Chọn bảng dữ liệu</option>
                          {dataTables.filter(t => t.module === "work").map(table => (
                            <option key={table.id} value={table.id}>{table.name}</option>
                          ))}
                        </select>
                      </div>
                      <Dashboard data={data} />
                    </div>
                  )}
                  {activeTab === "data" && (
                    <div className="space-y-4">
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
                        <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-lg shrink-0">
                            <TableIcon size={20} />
                          </div>
                          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto hide-scrollbar pb-1 sm:pb-0">
                            <select 
                              value={selectedTableId || ""} 
                              onChange={(e) => setSelectedTableId(e.target.value)}
                              className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none min-w-[150px] sm:min-w-[200px] shrink-0"
                            >
                              <option value="" disabled>-- Chọn bảng dữ liệu --</option>
                              {dataTables.filter(t => t.module === selectedModule).map((t, idx) => (
                                <option key={t.id || `table-opt-${idx}`} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                            <button 
                              onClick={() => {
                                setNewTableName("");
                                setIsTableModalOpen(true);
                              }}
                              className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all active:scale-95"
                              title="Thêm bảng mới"
                            >
                              <Plus size={18} />
                            </button>
                            {selectedTableId && (
                              <button 
                                onClick={() => {
                                  setTableToDeleteId(selectedTableId);
                                  setIsConfirmDeleteTableModalOpen(true);
                                }}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                title="Xóa bảng hiện tại"
                              >
                                <Trash2 size={18} />
                              </button>
                            )}
                          </div>
                        </div>
                        {selectedTableId && (
                          <div className="text-xs text-gray-400 font-medium italic">
                            Đang hiển thị dữ liệu từ: <span className="text-blue-600 font-bold">{dataTables.find(t => t.id === selectedTableId)?.name}</span>
                          </div>
                        )}
                      </div>

                      {selectedTableId ? (
                        <DataGrid 
                          data={data} 
                          mappings={mappings}
                          onAddRow={handleAddRow} 
                          onUpdateRow={handleUpdateRow} 
                          onDeleteRow={handleDeleteRow} 
                          onOpenFullView={() => setIsFullViewOpen(true)}
                          onExportList={triggerPrintList}
                          onPrintRange={() => setIsPrintRangeModalOpen(true)}
                          onPrintNTVL={handlePrintNTVL}
                          onPrintCover={handlePrintCover}
                          onPreviewForm={handlePreviewForm}
                          onClearData={handleClearData}
                          onImportExcel={handleImportExcel}
                          onUploadImages={handleUploadImages}
                          isUploadingImages={isUploadingImages}
                          uploadProgress={uploadProgress}
                          module={selectedModule!}
                          user={user}
                          selectedProjectId={selectedProjectId}
                          selectedPackageId={selectedPackageId}
                          selectedItemId={selectedItemId}
                          selectedTableId={selectedTableId}
                          setData={setData}
                          checklistColumns={checklistColumns}
                          setChecklistColumns={setChecklistColumns}
                          autoTickPass={autoTickPass}
                          setAutoTickPass={handleToggleAutoTickPass}
                        />
                      ) : (
                        <div className="h-64 flex flex-col items-center justify-center bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400 space-y-4">
                          <TableIcon size={48} className="opacity-20" />
                          <div className="text-center">
                            <p className="font-bold text-gray-500">Chưa chọn bảng dữ liệu</p>
                            <p className="text-sm">Vui lòng chọn một bảng từ danh sách hoặc tạo bảng mới để bắt đầu nhập liệu.</p>
                          </div>
                          <button 
                            onClick={() => {
                              setNewTableName("");
                              setIsTableModalOpen(true);
                            }}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all active:scale-95 shadow-md shadow-blue-100 flex items-center gap-2"
                          >
                            <Plus size={18} />
                            Tạo bảng dữ liệu đầu tiên
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {activeTab === "mapping" && (
                    <MappingTable 
                      mappings={mappings} 
                      checklists={checklists}
                      onAddMapping={handleAddMapping} 
                      onUpdateMapping={handleUpdateMapping} 
                      onDeleteMapping={handleDeleteMapping}
                      onUpdateChecklist={handleUpdateChecklist}
                      onGenerateAllChecklists={handleGenerateAllChecklists}
                      onImportTemplate={handleImportTemplate}
                      onAIGenerateItems={handleAIGenerateItems}
                      onImportFromLibrary={handleImportFromLibrary}
                      isGeneratingAll={isGeneratingAll}
                      isGeneratingItems={isGeneratingItems}
                    />
                  )}
                  {activeTab === "project" && (
                    <div className="max-w-4xl mx-auto">
                      <ProjectSetup projectInfo={projectInfo} onSave={handleSaveProject} />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </motion.div>
        ) : (
          <motion.div 
            key="material-module-container"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex-1 flex flex-col overflow-hidden"
          >
            {/* Navigation */}
                <nav className="shadow-lg z-40 relative border-b border-white/10 overflow-x-auto hide-scrollbar" style={{ background: 'var(--theme-gradient)' }}>
                  <div className={cn("flex relative min-w-max", isMobile ? "px-2 gap-2" : "px-8 gap-8")}>
                    {/* Gooey Background Layer */}
                    <div className={cn("absolute inset-0 pointer-events-none flex", isMobile ? "px-2 gap-2" : "px-8 gap-8")} style={{ filter: 'url(#goo)' }}>
                      {[
                        { id: "project", label: "THÔNG TIN CHUNG", icon: Settings },
                        { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
                        { id: "data", label: "BẢNG DATA", icon: TableIcon },
                        { id: "mapping", label: "CHI TIẾT HẠNG MỤC", icon: Database },
                      ].map((tab) => (
                        <div key={tab.id} className={cn(
                          "relative flex items-center justify-center uppercase tracking-widest",
                          isMobile ? "py-2 px-4 flex-col gap-1 text-[8px]" : "py-5 flex-1 flex-row gap-2 text-[10px] font-black"
                        )}>
                          {/* Invisible content to force exact same size */}
                          <tab.icon size={isMobile ? 16 : 14} className="opacity-0" /> 
                          <span className={cn("whitespace-nowrap opacity-0", isMobile ? "font-bold" : "font-black")}>{tab.label}</span>
                          
                          {activeTab === tab.id && (
                            <motion.div
                              layoutId="gooey-pill-material"
                              className={cn("absolute bg-white rounded-2xl shadow-sm", isMobile ? "-inset-x-1 inset-y-0" : "inset-y-2.5 -inset-x-2")}
                              transition={{
                                type: "spring",
                                stiffness: 140,
                                damping: 18,
                                mass: 1
                              }}
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    {[
                      { id: "project", label: "THÔNG TIN CHUNG", icon: Settings },
                      { id: "dashboard", label: "DASHBOARD", icon: LayoutDashboard },
                      { id: "data", label: "BẢNG DATA", icon: TableIcon },
                      { id: "mapping", label: "CHI TIẾT HẠNG MỤC", icon: Database },
                    ].map((tab) => (
                      <button 
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={cn(
                          "relative transition-all flex items-center justify-center uppercase tracking-widest z-10",
                          isMobile ? "py-2 px-4 flex-col gap-1 text-[8px]" : "py-5 flex-1 flex-row gap-2 text-[10px] font-black",
                          activeTab === tab.id ? "text-slate-900" : "text-white/60 hover:text-white"
                        )}
                      >
                        <tab.icon size={isMobile ? 16 : 14} /> 
                        <span className={cn("whitespace-nowrap", isMobile ? "font-bold" : "font-black")}>{tab.label}</span>
                      </button>
                    ))}
                  </div>
                </nav>

                <main className="flex-1 overflow-auto p-6 bg-gray-50 relative">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeTab}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="h-full w-full"
                    >
                      {activeTab === "project" && (
                        <div className="max-w-4xl mx-auto">
                          <ProjectSetup projectInfo={projectInfo} onSave={handleSaveProject} />
                        </div>
                      )}
                      {activeTab === "dashboard" && (
                        <div className="space-y-6">
                          <div className="flex items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
                            <h2 className="text-base sm:text-lg font-bold text-slate-800 whitespace-nowrap overflow-hidden text-ellipsis min-w-0">Dashboard</h2>
                            <select 
                              value={selectedTableId || ""} 
                              onChange={(e) => setSelectedTableId(e.target.value)}
                              className="bg-slate-50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-amber-500 focus:border-amber-500 block p-2.5 shrink-0 max-w-[150px] sm:max-w-none"
                            >
                              <option value="">Chọn bảng dữ liệu</option>
                              {dataTables.filter(t => t.module === "material").map(table => (
                                <option key={table.id} value={table.id}>{table.name}</option>
                              ))}
                            </select>
                          </div>
                          <Dashboard data={data} />
                        </div>
                      )}
                      {activeTab === "data" && (
                        <div className="w-full space-y-4">
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
                            <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto">
                              <div className="p-2 bg-amber-50 text-amber-600 rounded-lg shrink-0">
                                <TableIcon size={20} />
                              </div>
                              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto hide-scrollbar pb-1 sm:pb-0">
                                <select 
                                  value={selectedTableId || ""} 
                                  onChange={(e) => setSelectedTableId(e.target.value)}
                                  className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm font-bold text-gray-700 focus:ring-2 focus:ring-amber-500 outline-none min-w-[150px] sm:min-w-[200px] shrink-0"
                                >
                                  <option value="" disabled>-- Chọn bảng dữ liệu --</option>
                                  {dataTables.filter(t => t.module === selectedModule).map((t, idx) => (
                                    <option key={t.id || `table-opt-${idx}`} value={t.id}>{t.name}</option>
                                  ))}
                                </select>
                                <button 
                                  onClick={() => {
                                    setNewTableName("");
                                    setIsTableModalOpen(true);
                                  }}
                                  className="p-2 bg-amber-600 text-white rounded-lg hover:bg-amber-700 transition-all active:scale-95"
                                  title="Thêm bảng mới"
                                >
                                  <Plus size={18} />
                                </button>
                                {selectedTableId && (
                                  <button 
                                    onClick={() => {
                                      setTableToDeleteId(selectedTableId);
                                      setIsConfirmDeleteTableModalOpen(true);
                                    }}
                                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                    title="Xóa bảng hiện tại"
                                  >
                                    <Trash2 size={18} />
                                  </button>
                                )}
                              </div>
                            </div>
                            {selectedTableId && (
                              <div className="text-xs text-gray-400 font-medium italic">
                                Đang hiển thị dữ liệu từ: <span className="text-amber-600 font-bold">{dataTables.find(t => t.id === selectedTableId)?.name}</span>
                              </div>
                            )}
                          </div>

                          {selectedTableId ? (
                            <DataGrid 
                              data={data} 
                              mappings={mappings}
                              onAddRow={handleAddRow} 
                              onUpdateRow={handleUpdateRow} 
                              onDeleteRow={handleDeleteRow} 
                              onOpenFullView={() => setIsFullViewOpen(true)}
                              onExportList={triggerPrintList}
                              onPrintRange={() => setIsPrintRangeModalOpen(true)}
                              onPrintNTVL={handlePrintNTVL}
                              onPrintCover={handlePrintCover}
                              onPreviewForm={handlePreviewForm}
                              onClearData={handleClearData}
                              onImportExcel={handleImportExcel}
                              onUploadImages={handleUploadImages}
                              isUploadingImages={isUploadingImages}
                              uploadProgress={uploadProgress}
                              showQuantityTable={true}
                              module={selectedModule!}
                              user={user}
                              selectedProjectId={selectedProjectId}
                              selectedPackageId={selectedPackageId}
                              selectedItemId={selectedItemId}
                              selectedTableId={selectedTableId}
                              setData={setData}
                              checklistColumns={checklistColumns}
                              setChecklistColumns={setChecklistColumns}
                              autoTickPass={autoTickPass}
                              setAutoTickPass={handleToggleAutoTickPass}
                            />
                          ) : (
                            <div className="h-64 flex flex-col items-center justify-center bg-white rounded-xl border-2 border-dashed border-gray-200 text-gray-400 space-y-4">
                              <TableIcon size={48} className="opacity-20" />
                              <div className="text-center">
                                <p className="font-bold text-gray-500">Chưa chọn bảng dữ liệu</p>
                                <p className="text-sm">Vui lòng chọn một bảng từ danh sách hoặc tạo bảng mới để bắt đầu nhập liệu.</p>
                              </div>
                              <button 
                                onClick={() => {
                                  setNewTableName("");
                                  setIsTableModalOpen(true);
                                }}
                                className="px-6 py-2 bg-amber-600 text-white rounded-lg font-bold hover:bg-amber-700 transition-all active:scale-95 shadow-md shadow-amber-100 flex items-center gap-2"
                              >
                                <Plus size={18} />
                                Tạo bảng dữ liệu đầu tiên
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      {activeTab === "mapping" && (
                        <div className="w-full">
                          <CategoryManager 
                            mappings={mappings} 
                            onAddMapping={handleAddMapping}
                            onUpdateMapping={handleUpdateMapping}
                            onDeleteMapping={handleDeleteMapping}
                          />
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </main>
              </motion.div>
            )
          ) : (
            <motion.main 
              key="no-item-selected"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex-1 flex items-center justify-center p-8 bg-gray-50 text-center"
            >
            <div className="max-w-md w-full text-center space-y-6">
              <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <Briefcase size={48} />
              </div>
              <div className="space-y-4">
                <h2 className="text-4xl font-black tracking-tighter uppercase flex flex-wrap justify-center gap-x-3">
                  <span className="text-slate-900">CHÀO MỪNG</span>
                  <span className="font-light" style={{ color: 'color-mix(in srgb, var(--theme-color, #2563eb), transparent 60%)' }}>TRỞ LẠI!</span>
                </h2>
                <div className="h-1 w-16 rounded-full mx-auto bg-blue-600/20" />
                <p className="text-slate-500 font-medium">Vui lòng chọn một hạng mục thi công từ Sidebar bên trái hoặc tạo mới để bắt đầu làm việc.</p>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 text-left space-y-3">
                <p className="text-xs font-bold text-blue-800 uppercase tracking-wider">Hướng dẫn nhanh:</p>
                <ul className="text-sm text-blue-700 space-y-2">
                  <li className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px]">1</div>
                    Tạo dự án mới ở góc trên Sidebar.
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px]">2</div>
                    Thêm gói thầu vào dự án.
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-blue-600 text-white rounded-full flex items-center justify-center text-[10px]">3</div>
                    Thêm hạng mục thi công vào gói thầu và bắt đầu nhập liệu.
                  </li>
                </ul>
              </div>
            </div>
            </motion.main>
          )}
          </AnimatePresence>
        </div>
    </div>

      {/* Generate Progress Modal */}
      {generateModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b flex justify-between items-center bg-gray-50">
              <h3 className="font-bold text-gray-800 flex items-center gap-2">
                <Zap size={18} className="text-blue-600" /> Quá trình tạo Checklist tự động
              </h3>
              {!isGeneratingAll && (
                <button onClick={() => setGenerateModalOpen(false)} className="text-gray-500 hover:text-gray-700">
                  <X size={20} />
                </button>
              )}
            </div>

            {!isGeneratingAll && (
              <div className="p-4 bg-blue-50/50 border-b border-blue-100">
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-3 ml-1">Chọn phong cách Checklist</p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setChecklistStyle("simple")}
                    className={cn(
                      "flex flex-col gap-1 p-3 rounded-xl border-2 transition-all text-left",
                      checklistStyle === "simple" 
                        ? "bg-white border-blue-500 shadow-md" 
                        : "bg-transparent border-transparent hover:bg-white/50"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", checklistStyle === "simple" ? "border-blue-500" : "border-slate-300")}>
                        {checklistStyle === "simple" && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                      </div>
                      <span className={cn("text-xs font-bold", checklistStyle === "simple" ? "text-blue-600" : "text-slate-600")}>Đơn giản</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">Ngắn gọn, ít bị soi, đủ công tác để lấy tiền.</p>
                  </button>
                  <button
                    onClick={() => setChecklistStyle("professional")}
                    className={cn(
                      "flex flex-col gap-1 p-3 rounded-xl border-2 transition-all text-left",
                      checklistStyle === "professional" 
                        ? "bg-white border-blue-500 shadow-md" 
                        : "bg-transparent border-transparent hover:bg-white/50"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div className={cn("w-4 h-4 rounded-full border-2 flex items-center justify-center", checklistStyle === "professional" ? "border-blue-500" : "border-slate-300")}>
                        {checklistStyle === "professional" && <div className="w-2 h-2 bg-blue-500 rounded-full" />}
                      </div>
                      <span className={cn("text-xs font-bold", checklistStyle === "professional" ? "text-blue-600" : "text-slate-600")}>Chuyên nghiệp</span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-tight">Bài bản, chi tiết, đầy đủ các bước kỹ thuật.</p>
                  </button>
                </div>
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {itemsToGenerate.map((item, idx) => {
                const status = generateProgress[item.code] || "pending";
                return (
                  <div key={item.id || `gen-item-${idx}`} className="flex items-center justify-between p-3 border rounded-lg bg-white">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 flex items-center justify-center">
                        {status === "pending" && <div className="w-2 h-2 bg-gray-300 rounded-full" />}
                        {status === "loading" && <Loader2 size={16} className="text-blue-500 animate-spin" />}
                        {status === "success" && <CheckSquare size={16} className="text-green-500" />}
                        {status === "error" && <X size={16} className="text-red-500" />}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800">{item.code}</p>
                        <p className="text-xs text-gray-500">{item.name}</p>
                      </div>
                    </div>
                    <div className="text-xs font-medium">
                      {status === "pending" && <span className="text-gray-400">Chờ xử lý</span>}
                      {status === "loading" && <span className="text-blue-500">Đang tạo...</span>}
                      {status === "success" && <span className="text-green-500">Thành công</span>}
                      {status === "error" && <span className="text-red-500">Thất bại</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
              {!isGeneratingAll && (
                <button
                  onClick={() => setGenerateModalOpen(false)}
                  className="px-4 py-2 rounded-md font-bold text-gray-600 hover:bg-gray-200 transition-all"
                >
                  Đóng
                </button>
              )}
              <button
                onClick={startGeneratingAllChecklists}
                disabled={isGeneratingAll || itemsToGenerate.every(item => generateProgress[item.code] === "success")}
                className={cn(
                  "px-4 py-2 rounded-md font-bold transition-all flex items-center gap-2",
                  isGeneratingAll || itemsToGenerate.every(item => generateProgress[item.code] === "success")
                    ? "bg-gray-200 text-gray-400 cursor-not-allowed" 
                    : "bg-blue-600 text-white hover:bg-blue-700"
                )}
              >
                {isGeneratingAll ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Đang xử lý...
                  </>
                ) : itemsToGenerate.every(item => generateProgress[item.code] === "success") ? (
                  "Đã hoàn thành"
                ) : (
                  "Bắt đầu tạo"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print View */}
      {isExporting && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center backdrop-blur-md">
          <div className="bg-white p-10 rounded-3xl shadow-2xl flex flex-col items-center gap-6 max-w-md text-center">
            <div className="relative">
              <Loader2 className="w-16 h-16 text-blue-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Printer className="w-6 h-6 text-blue-400" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="font-bold text-2xl text-gray-800">
                {printType === "list" ? "Đang kết xuất danh sách hồ sơ." : "Đang Render Hồ Sơ..."}
              </h3>
              <p className="text-gray-500">Hệ thống đang chuẩn bị dữ liệu và dàn trang in. Vui lòng không đóng trình duyệt.</p>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
              <div className="bg-blue-600 h-full animate-[shimmer_2s_infinite] w-full origin-left"></div>
            </div>
          </div>
        </div>
      )}

      {isBrandModalOpen && <BrandModal />}
      {isFullViewOpen && <FullViewModal />}
      {isPreviewOpen && <FormPreviewModal />}
      {isExportListModalOpen && <ExportListModal />}
      {isPrintRangeModalOpen && <PrintRangeModal />}

      {/* Create Table Modal */}
      {isTableModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-sm space-y-4 border border-gray-100">
            <div className="flex items-center gap-3 text-blue-600">
              <div className="p-2 bg-blue-50 rounded-lg">
                <TableIcon size={24} />
              </div>
              <h3 className="font-bold text-xl text-gray-800">Tạo Bảng Dữ Liệu</h3>
            </div>
            <p className="text-sm text-gray-500">Nhập tên cho bảng dữ liệu mới của bạn để bắt đầu quản lý.</p>
            <input 
              className="w-full p-3 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 bg-gray-50 transition-all"
              placeholder="Ví dụ: Bảng kiểm tra cốt thép..."
              value={newTableName}
              onChange={e => setNewTableName(e.target.value)}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && newTableName.trim()) {
                  handleCreateDataTable(newTableName);
                  setIsTableModalOpen(false);
                }
              }}
            />
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setIsTableModalOpen(false)} 
                className="px-4 py-2 text-gray-500 font-bold hover:bg-gray-100 rounded-lg transition-all"
              >
                Hủy
              </button>
              <button 
                onClick={() => { 
                  handleCreateDataTable(newTableName); 
                  setIsTableModalOpen(false); 
                }}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50 disabled:shadow-none"
                disabled={!newTableName.trim()}
              >
                Tạo Bảng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Table Modal */}
      {isConfirmDeleteTableModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-sm space-y-4 border border-red-100">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2 bg-red-50 rounded-lg">
                <Trash2 size={24} />
              </div>
              <h3 className="font-bold text-xl text-gray-800">Xác Nhận Xóa Bảng</h3>
            </div>
            <p className="text-sm text-gray-500">
              Bạn có chắc chắn muốn xóa bảng <span className="font-bold text-gray-800">"{dataTables.find(t => t.id === tableToDeleteId)?.name}"</span>? 
              Toàn bộ dữ liệu trong bảng này sẽ bị mất vĩnh viễn.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button 
                onClick={() => setIsConfirmDeleteTableModalOpen(false)} 
                className="px-4 py-2 text-gray-500 font-bold hover:bg-gray-100 rounded-lg transition-all"
              >
                Hủy
              </button>
              <button 
                onClick={() => { 
                  if (tableToDeleteId) handleDeleteDataTable(tableToDeleteId); 
                  setIsConfirmDeleteTableModalOpen(false); 
                }}
                className="px-6 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
              >
                Xóa Vĩnh Viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print View Container - Off-screen but not zero height */}
      <div style={{ position: 'absolute', top: '-10000px', left: '-10000px', width: printType === "list" ? '297mm' : '210mm' }}>
        <div ref={printRef} className="bg-white text-black font-serif p-0 m-0">
          {printType === "docs" && printRange && data.slice(printRange.start - 1, printRange.end).map((row, idx) => {
            const itemMap = mappings.find(m => m.type === "item" && m.code === row.itemCode && (selectedModule === "material" ? m.module === "material" : (m.module === "work" || !m.module)));
            const zoneMap = mappings.find(m => m.type === "zone" && m.code === row.zoneCode && (selectedModule === "material" ? m.module === "material" : (m.module === "work" || !m.module)));
            const checklist = checklists[sanitizeId(row.itemCode)];

            if (selectedModule === "material") {
              return (
                <div key={row.id || `print-row-${idx}`} className="space-y-0">
                  <NTVLTemplate 
                    projectInfo={projectInfo} 
                    row={row} 
                    itemMap={itemMap} 
                    zoneMap={zoneMap}
                    checklist={checklist}
                    autoTickPass={autoTickPass}
                    resultColumns={checklistColumns}
                  />
                </div>
              );
            }

            return (
              <div key={row.id || `print-row-${idx}`} className="space-y-0">
                <div className="break-after-page">
                  <RequestForm 
                    projectInfo={projectInfo} 
                    row={row} 
                    itemMap={itemMap} 
                    zoneMap={zoneMap} 
                  />
                </div>
                <div className="break-after-page">
                  {projectInfo.inspectionMinutesLayout === 'v2' ? (
                    <InspectionMinutesV2 
                      projectInfo={projectInfo} 
                      row={row} 
                      itemMap={itemMap} 
                      zoneMap={zoneMap} 
                    />
                  ) : (
                    <InspectionMinutes 
                      projectInfo={projectInfo} 
                      row={row} 
                      itemMap={itemMap} 
                      zoneMap={zoneMap} 
                    />
                  )}
                </div>
                <div className="break-after-page">
                  <ChecklistForm 
                    projectInfo={projectInfo}
                    row={row} 
                    itemMap={itemMap} 
                    zoneMap={zoneMap}
                    checklist={checklist} 
                    autoTickPass={autoTickPass}
                    resultColumns={checklistColumns}
                  />
                </div>
              </div>
            );
          })}

          {printType === "cover" && projectInfo && (
            <CoverTemplate 
              projectInfo={projectInfo} 
              module={selectedModule!}
              projectThumbnail={projects.find(p => p.id === selectedProjectId)?.backgroundImageUrl}
            />
          )}

          {printType === "ntvl" && ntvlRowId && projectInfo && (
            <div className="print-container">
              {(() => {
                const row = data.find(r => r.id === ntvlRowId);
                if (!row) return null;
                const itemMap = mappings.find(m => m.type === "item" && m.code === row.itemCode && m.module === "material");
                const zoneMap = mappings.find(m => m.type === "zone" && m.code === row.zoneCode && m.module === "material");
                const checklist = checklists[sanitizeId(row.itemCode)];
                return (
                  <NTVLTemplate 
                    projectInfo={projectInfo} 
                    row={row} 
                    itemMap={itemMap} 
                    zoneMap={zoneMap} 
                    checklist={checklist}
                    autoTickPass={autoTickPass}
                    resultColumns={checklistColumns}
                  />
                );
              })()}
            </div>
          )}

          {printType === "list" && selectedExportIds.length > 0 && projectInfo && (
            <>
              <style dangerouslySetInnerHTML={{ __html: `
                @media print {
                  @page { size: A4 landscape; margin: 10mm 15mm; }
                }
              `}} />
              <div className="print-container print-landscape space-y-6 text-[14px]">
                <div className="flex justify-between items-start">
                <div>
                  {projectInfo.clientLogoUrl && <img src={projectInfo.clientLogoUrl} alt="Logo CĐT" className="h-16 w-auto" referrerPolicy="no-referrer" />}
                </div>
                <div className="flex flex-col items-end">
                  {projectInfo.contractorLogoUrl && <img src={projectInfo.contractorLogoUrl} alt="Logo Nhà Thầu" className="h-16 w-auto mb-2" referrerPolicy="no-referrer" />}
                  <div className="italic text-[13px]">................., ngày ...... tháng ...... năm ..........</div>
                </div>
              </div>

              <div className="text-center font-bold text-[14px] uppercase mt-4 mb-6">
                DANH MỤC HỒ SƠ CHẤT LƯỢNG CƠ ĐIỆN
              </div>

              <div className="space-y-3 text-left mb-6 text-[14px]">
                <div>Dự án: {projectInfo.projectName}</div>
                <div>Địa điểm xây dựng: {projectInfo.location}</div>
                <div>Chủ đầu tư: {projectInfo.investor}</div>
                <div>Tư vấn giám sát: {projectInfo.tvgs}</div>
                <div>Nhà thầu thi công: {projectInfo.contractor}</div>
              </div>

              <table className="w-full border-collapse border border-black text-[13px]">
                <thead>
                  <tr className="font-bold text-center">
                    <th className="border border-black py-3 px-2 w-12">STT</th>
                    <th className="border border-black py-3 px-2">NỘI DUNG CÔNG VIỆC</th>
                    <th className="border border-black py-3 px-2 w-[25%]">VỊ TRÍ</th>
                    <th className="border border-black py-3 px-2 w-[25%]">SỐ BIÊN BẢN</th>
                    <th className="border border-black py-3 px-2 w-[12%]">NGÀY NGHIỆM THU</th>
                    <th className="border border-black py-3 px-2 w-[12%]">GHI CHÚ</th>
                  </tr>
                </thead>
                <tbody>
                  {data.filter(r => selectedExportIds.includes(r.id!)).map((row, idx) => {
                    const itemMap = mappings.find(m => m.type === "item" && m.code === row.itemCode);
                    const zoneMap = mappings.find(m => m.type === "zone" && m.code === row.zoneCode);
                    
                    // Format date to dd/mm/yyyy
                    let formattedDate = row.inspectionDate;
                    if (formattedDate && formattedDate.includes("-")) {
                      const parts = formattedDate.split("-");
                      if (parts.length === 3) {
                        formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                      }
                    }

                    // Generate doc code
                    const docCode = `${projectInfo.prefix || "PREFIX"}/BBNT/CV/MEP/${row.itemCode}/${row.zoneCode}/${row.docNumber}`;

                    return (
                      <tr key={row.id || `list-row-${idx}`}>
                        <td className="border border-black py-4 px-2 text-center">{idx + 1}</td>
                        <td className="border border-black py-4 px-2">Nghiệm thu {itemMap?.name?.toLowerCase()}</td>
                        <td className="border border-black py-4 px-2">{row.areaName} ({zoneMap?.name})</td>
                        <td className="border border-black py-4 px-2">{docCode}</td>
                        <td className="border border-black py-4 px-2 text-center">{formattedDate}</td>
                        <td className="border border-black py-4 px-2"></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              <div className="mt-8 grid grid-cols-3 text-center font-bold gap-4 text-[13px]">
                <div className="space-y-24">
                  <div>BAN QUẢN LÝ DỰ ÁN</div>
                  <div className="font-bold uppercase">{projectInfo.clientSigner || ""}</div>
                </div>
                <div className="space-y-24">
                  <div>TƯ VẤN GIÁM SÁT</div>
                  <div className="font-bold uppercase">{projectInfo.tvgsSigner || ""}</div>
                </div>
                <div className="space-y-24">
                  <div>NHÀ THẦU THI CÔNG</div>
                  <div className="font-bold uppercase">{projectInfo.contractorSigner || ""}</div>
                </div>
              </div>
              </div>
            </>
          )}
        </div>
      </div>
      {/* Image Upload Processing Modal */}
      <AnimatePresence>
        {isUploadingImages && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl overflow-hidden border border-white/20"
            >
              <div className="p-8 bg-amber-500 text-white flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-2xl">
                    <Sparkles size={24} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="font-black text-xl uppercase tracking-tighter">Hệ thống đang xử lý ảnh</h3>
                    <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">Vui lòng đợi trong giây lát...</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-black leading-none">{Math.round((uploadingFiles.filter(f => f.status === 'Hoàn tất').length / (uploadingFiles.length || 1)) * 100)}%</p>
                  <p className="text-[9px] font-bold uppercase tracking-widest mt-1 opacity-60">Tiến độ tổng thể</p>
                </div>
              </div>

              <div className="p-8">
                <div className="max-h-[300px] overflow-y-auto rounded-2xl border border-slate-100">
                  <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-slate-50 text-[10px] font-bold uppercase text-slate-400 tracking-widest border-b">
                      <tr>
                        <th className="p-4">Tên file</th>
                        <th className="p-4 text-center">Dung lượng</th>
                        <th className="p-4 text-right">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {uploadingFiles.map((file) => (
                        <tr key={file.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <FileSpreadsheet size={16} className="text-amber-500" />
                              <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{file.name}</span>
                            </div>
                          </td>
                          <td className="p-4 text-center text-[10px] font-mono text-slate-400">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </td>
                          <td className="p-4 text-right">
                            <span className={cn(
                              "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                              file.status === 'Hoàn tất' ? "bg-emerald-100 text-emerald-600" :
                              file.status === 'Lỗi' ? "bg-red-100 text-red-600" :
                              "bg-amber-100 text-amber-600 animate-pulse"
                            )}>
                              {file.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-8 flex items-center gap-4 p-5 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow-sm">
                    <Loader2 size={24} className="text-amber-500 animate-spin" />
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-end mb-2">
                      <p className="text-xs font-black text-slate-700 uppercase tracking-tight">Đang bóc tách dữ liệu bằng AI...</p>
                      <p className="text-[10px] font-bold text-slate-400">{uploadingFiles.filter(f => f.status === 'Hoàn tất').length} / {uploadingFiles.length} file</p>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <motion.div 
                        className="h-full bg-amber-500"
                        initial={{ width: 0 }}
                        animate={{ width: `${(uploadingFiles.filter(f => f.status === 'Hoàn tất').length / (uploadingFiles.length || 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* Brand Input Modal */}
      <AnimatePresence>
        {isBrandModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[300] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden border border-white/20"
            >
              <div className="p-8 bg-amber-500 text-white">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-white/20 rounded-2xl">
                    <Library size={24} />
                  </div>
                  <div>
                    <h3 className="font-black text-xl uppercase tracking-tighter">Bổ sung Nhãn hiệu</h3>
                    <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">Ảnh {currentProcessingIdx + 1} / {pendingExtractedData.length}</p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <p className="text-sm text-slate-600 leading-relaxed">
                  AI không tìm thấy thông tin nhãn hiệu cho các vật tư trong ảnh này. Bạn có muốn nhập nhãn hiệu chung cho tất cả không?
                </p>
                
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nhãn hiệu / Thương hiệu</label>
                  <input 
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all outline-none font-bold text-slate-700"
                    placeholder="VD: Hòa Phát, Tiền Phong..."
                    value={currentBrandInput}
                    onChange={e => setCurrentBrandInput(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => processExtractedData(pendingExtractedData, currentProcessingIdx, "")}
                    className="flex-1 py-4 px-6 bg-slate-100 text-slate-600 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                  >
                    Để trống
                  </button>
                  <button 
                    onClick={() => processExtractedData(pendingExtractedData, currentProcessingIdx, currentBrandInput)}
                    className="flex-1 py-4 px-6 bg-amber-500 text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-amber-600 transition-all active:scale-95 shadow-lg shadow-amber-500/20"
                  >
                    Xác nhận
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

const GooeyFilter = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}>
    <defs>
      <filter id="goo">
        <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
        <feColorMatrix 
          in="blur" 
          mode="matrix" 
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 25 -12" 
          result="goo" 
        />
      </filter>
    </defs>
  </svg>
);
