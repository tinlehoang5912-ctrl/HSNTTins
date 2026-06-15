import React, { useState } from "react";
import { Project, Package, ConstructionItem, GlobalSettings } from "../types";
import { Settings, Trash2, Plus, MapPin, Upload, Briefcase, LogOut, ChevronRight, Search, Menu, Palette, ArrowLeft, Package as PackageIcon, Layers, GripVertical, Share2, Globe, Lock, Users, X as XIcon } from "lucide-react";
import { cn, compressImage } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";

type HierarchyType = 'project' | 'package' | 'item';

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

interface HierarchyGridProps {
  type: HierarchyType;
  items: any[];
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onUpdate: (id: string, updates: any) => void;
  onDelete: (id: string) => void;
  onReorder: (items: any[]) => void;
  onJoinProject?: (code: string) => void;
  onBack?: () => void;
  user: any;
  onLogout: () => void;
  globalSettings: GlobalSettings;
  onUpdateGlobalSettings: (updates: Partial<GlobalSettings>) => void;
  parentName?: string;
}

export const HierarchyGrid = ({ 
  type,
  items, 
  onSelect, 
  onCreate, 
  onUpdate, 
  onDelete,
  onReorder,
  onJoinProject,
  onBack,
  user,
  onLogout,
  globalSettings,
  onUpdateGlobalSettings,
  parentName
}: HierarchyGridProps) => {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isGlobalSettingsModalOpen, setIsGlobalSettingsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [newName, setNewName] = useState("");
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [shareEmail, setShareEmail] = useState("");
  const [zoomingItemId, setZoomingItemId] = useState<string | null>(null);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [projectJoinCode, setProjectJoinCode] = useState("");
  const [isJoining, setIsJoining] = useState(false);

  const handleSelect = (id: string) => {
    onSelect(id);
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    
    const reorderedItems = Array.from(items);
    const [removed] = reorderedItems.splice(result.source.index, 1);
    reorderedItems.splice(result.destination.index, 0, removed);
    
    onReorder(reorderedItems);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, itemId: string, field: 'backgroundImageUrl' | 'logoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedBase64 = await compressImage(file);
      onUpdate(itemId, { [field]: compressedBase64 });
      if (editingItem && editingItem.id === itemId) {
        setEditingItem({ ...editingItem, [field]: compressedBase64 });
      }
    } catch (err) {
      console.error("Failed to compress image", err);
      alert("Không thể nén ảnh. Vui lòng thử lại với ảnh khác.");
    }
  };

  const handleGlobalFileChange = async (e: React.ChangeEvent<HTMLInputElement>, field: 'backgroundImageUrl' | 'logoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressedBase64 = await compressImage(file);
      onUpdateGlobalSettings({ [field]: compressedBase64 });
    } catch (err) {
      console.error("Failed to compress global image", err);
      alert("Không thể nén ảnh. Vui lòng thử lại với ảnh khác.");
    }
  };

  const getTitleParts = () => {
    switch (type) {
      case 'project': return { bold: "DỰ ÁN", light: "CỦA TÔI" };
      case 'package': return { bold: "GÓI THẦU", light: "CỦA TÔI" };
      case 'item': return { bold: "HẠNG MỤC", light: "CỦA TÔI" };
      default: return { bold: "DANH SÁCH", light: "" };
    }
  };

  const getSubtitle = () => {
    switch (type) {
      case 'project': return "Nền tảng số hóa quản lý chất lượng và hồ sơ nghiệm thu thông minh, kiến tạo chuẩn mực mới cho sự minh bạch và hiệu quả trong mọi công trình.";
      case 'package': return `Quản lý tập trung các gói thầu chiến lược của dự án ${parentName || "..."}. Theo dõi sát sao từng giai đoạn thi công để đảm bảo sự đồng bộ và chất lượng vượt trội.`;
      case 'item': return `Kiểm soát chi tiết từng hạng mục thi công thuộc gói thầu ${parentName || "..."}. Hệ thống hóa dữ liệu nghiệm thu, giúp quy trình kiểm tra trở nên nhanh chóng và chính xác tuyệt đối.`;
      default: return "";
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'project': return <Briefcase size={24} />;
      case 'package': return <PackageIcon size={24} strokeWidth={1.5} />;
      case 'item': return <Layers size={24} strokeWidth={1.5} />;
      default: return <Briefcase size={24} />;
    }
  };

  return (
    <div 
      className="min-h-screen bg-white text-slate-900 font-sans overflow-x-hidden relative"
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

      {/* Header - Always on top and unaffected by grid animation */}
      <header 
        className="fixed top-0 left-0 right-0 z-[300] px-4 sm:px-10 py-2 sm:py-5 flex justify-between items-center text-white transition-all duration-300"
        style={{ background: 'var(--theme-gradient)' }}
      >
        {/* Left: Back Button */}
        <div className="flex-1">
          {onBack && (
            <button 
              onClick={onBack}
              className="flex items-center gap-3 px-4 sm:px-6 py-2 sm:py-3 hover:bg-white/10 rounded-2xl transition-all group"
            >
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
              <span className="text-[11px] font-black uppercase tracking-widest hidden sm:block">Quay lại</span>
            </button>
          )}
        </div>

        {/* Center: Logo */}
        <div className="flex-none flex flex-col items-center mx-4">
          <div className="flex items-center gap-3">
            {globalSettings.logoUrl && (
              <img 
                src={globalSettings.logoUrl} 
                className="h-8 sm:h-12 w-auto object-contain brightness-0 invert transition-all duration-500" 
                referrerPolicy="no-referrer" 
              />
            )}
          </div>
        </div>

        {/* Right: Interface Settings & User */}
        <div className="flex-1 flex items-center gap-2 sm:gap-4 justify-end">
          <button 
            onClick={() => setIsGlobalSettingsModalOpen(true)}
            className="p-3 hover:bg-white/10 rounded-2xl transition-all items-center gap-2 group hidden sm:flex"
            title="Cài đặt giao diện"
          >
            <Palette size={22} />
            <span className="text-[10px] font-black uppercase tracking-widest hidden lg:block opacity-0 group-hover:opacity-100 transition-opacity">Giao diện</span>
          </button>

          <div className="h-10 w-[1px] bg-white/20 mx-2 hidden sm:block" />
          
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 sm:gap-4 p-2 sm:pr-4 hover:bg-white/10 rounded-[1.5rem] transition-all group border border-white/10"
          >
            <div className="text-right hidden md:block">
              <p className="text-[11px] font-black tracking-tight leading-none group-hover:text-white transition-colors">{user.displayName}</p>
              <p className="text-[9px] text-white/60 font-bold uppercase tracking-widest mt-1.5">{user.email}</p>
            </div>
            <div className="h-8 w-8 sm:h-10 sm:w-10 bg-white/10 rounded-xl flex items-center justify-center group-hover:bg-white/20 transition-colors">
              <LogOut size={16} className="sm:w-[18px] sm:h-[18px]" />
            </div>
          </button>
        </div>
      </header>

      {/* Animated Grid Content Container */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ 
          opacity: 1, 
          x: 0
        }}
        exit={{ opacity: 0, x: -20 }}
        transition={{ 
          duration: 0.3, 
          ease: "easeOut"
        }}
        className="relative z-10"
      >
        {/* Main Grid */}
        <main className="pt-32 pb-24 px-10 max-w-[1700px] mx-auto">
          <div className="flex flex-col items-center text-center mb-4 space-y-8">
            <div className="space-y-4">
              <h2 className="text-5xl sm:text-7xl font-black tracking-tighter leading-none flex flex-wrap justify-center gap-x-4">
                <span className="text-slate-900 uppercase">{getTitleParts().bold}</span>
                <span className="uppercase font-light" style={{ color: 'color-mix(in srgb, var(--theme-color), transparent 60%)' }}>{getTitleParts().light}</span>
              </h2>
              <div className="h-1.5 w-24 rounded-full mx-auto" style={{ background: 'var(--theme-gradient)' }} />
            </div>
            
            <p className="text-slate-500 text-lg sm:text-xl font-medium max-w-3xl mx-auto leading-relaxed">
              {getSubtitle()}
            </p>

            <div className="flex flex-wrap justify-center gap-4 mt-4">
              <button 
                onClick={() => { setNewName(""); setIsCreateModalOpen(true); }}
                className="px-10 py-5 text-white rounded-[2rem] font-black uppercase text-[10px] tracking-widest hover:opacity-90 transition-all active:scale-95 shadow-2xl shadow-[var(--theme-color)]/30 flex items-center gap-4 group"
                style={{ background: 'var(--theme-gradient)' }}
              >
                <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" /> Tạo {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'} mới
              </button>
              
              {type === 'project' && onJoinProject && (
                <button 
                  onClick={() => { setProjectJoinCode(""); setIsJoinModalOpen(true); }}
                  className="px-10 py-5 bg-white border-2 border-slate-200 text-slate-600 rounded-[2rem] font-black uppercase text-[10px] tracking-widest hover:border-[var(--theme-color)] hover:text-[var(--theme-color)] transition-all active:scale-95 flex items-center gap-4"
                >
                  <Users size={20} /> Truy cập bằng mã CODE
                </button>
              )}
            </div>
          </div>

        <div className="relative py-20 overflow-x-auto hide-scrollbar">
          {/* Central Axis */}
          <div 
            className="absolute top-1/2 left-0 right-0 h-[2px] -translate-y-1/2 z-0 opacity-20" 
            style={{ background: 'var(--theme-gradient)' }}
          />
          
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="timeline" direction="horizontal">
              {(provided) => (
                <div 
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                  className="flex items-center gap-16 sm:gap-24 px-10 sm:px-20 min-w-max relative z-10"
                >
                  {items.map((item, index) => {
                    const isEven = index % 2 === 0;
                    return (
                      <Draggable key={item.id} draggableId={item.id} index={index}>
                        {(provided, snapshot) => (
                          <div 
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={cn(
                              "flex flex-col items-center relative w-72 sm:w-96 h-[600px] justify-center group",
                              snapshot.isDragging && "z-50"
                            )}
                          >
                            {/* Point on the axis */}
                            <div 
                              {...provided.dragHandleProps}
                              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full border-[6px] border-white shadow-xl z-20 transition-all group-hover:scale-125 cursor-grab active:cursor-grabbing" 
                              style={{ background: 'var(--theme-gradient)' }}
                            >
                              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                <GripVertical size={12} className="text-white" />
                              </div>
                            </div>
                            
                            {/* Top Section */}
                            <div 
                              className={cn(
                                "absolute bottom-1/2 mb-12 w-full flex flex-col items-center transition-all duration-500",
                                isEven ? "cursor-pointer hover:-translate-y-2" : "pointer-events-none",
                                zoomingItemId === item.id && "opacity-0 scale-110"
                              )}
                              onClick={isEven ? () => handleSelect(item.id!) : undefined}
                            >
                              {isEven ? (
                                /* Thumbnail Card */
                                <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-white transition-all group-hover:shadow-[var(--theme-color)]/20">
                                  {item.backgroundImageUrl ? (
                                    <img 
                                      src={item.backgroundImageUrl} 
                                      alt={item.name} 
                                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-200">
                                      {getIcon()}
                                    </div>
                                  )}
                                  
                                  {/* Visibility Badge */}
                                  {type === 'project' && item.visibility && item.visibility !== 'private' && (
                                    <div className="absolute top-4 left-4 z-30">
                                      <div className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg backdrop-blur-md",
                                        item.visibility === 'public' ? "bg-emerald-500/90 text-white" : "bg-indigo-500/90 text-white"
                                      )}>
                                        {item.visibility === 'public' ? <Globe size={10} /> : <Users size={10} />}
                                        {item.visibility === 'public' ? 'Công khai' : 'Đã chia sẻ'}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {/* Action Buttons (Overlay) */}
                                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30 pointer-events-auto">
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingItem(item);
                                        setIsSettingsModalOpen(true);
                                      }}
                                      className="p-2 bg-white/90 backdrop-blur-md rounded-xl text-slate-600 hover:text-blue-600 transition-all shadow-lg"
                                    >
                                      <Settings size={16} />
                                    </button>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setItemToDelete(item);
                                      }}
                                      className="p-2 bg-white/90 backdrop-blur-md rounded-xl text-slate-600 hover:text-red-600 transition-all shadow-lg"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                /* Text Content */
                                <div className="text-center space-y-2 max-w-full px-4">
                                  <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-900 leading-tight group-hover:text-[var(--theme-color)] transition-colors">
                                    {item.name}
                                  </h3>
                                  {item.location && (
                                    <div className="flex items-center justify-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                      <MapPin size={12} />
                                      {item.location}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Bottom Section */}
                            <div 
                              className={cn(
                                "absolute top-1/2 mt-12 w-full flex flex-col items-center transition-all duration-500",
                                !isEven ? "cursor-pointer hover:translate-y-2" : "pointer-events-none"
                              )}
                              onClick={!isEven ? () => handleSelect(item.id!) : undefined}
                            >
                              {!isEven ? (
                                /* Thumbnail Card */
                                <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-white transition-all group-hover:shadow-[var(--theme-color)]/20">
                                  {item.backgroundImageUrl ? (
                                    <img 
                                      src={item.backgroundImageUrl} 
                                      alt={item.name} 
                                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-full h-full bg-slate-50 flex items-center justify-center text-slate-200">
                                      {getIcon()}
                                    </div>
                                  )}
                                  
                                  {/* Visibility Badge */}
                                  {type === 'project' && item.visibility && item.visibility !== 'private' && (
                                    <div className="absolute top-4 left-4 z-30">
                                      <div className={cn(
                                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg backdrop-blur-md",
                                        item.visibility === 'public' ? "bg-emerald-500/90 text-white" : "bg-indigo-500/90 text-white"
                                      )}>
                                        {item.visibility === 'public' ? <Globe size={10} /> : <Users size={10} />}
                                        {item.visibility === 'public' ? 'Công khai' : 'Đã chia sẻ'}
                                      </div>
                                    </div>
                                  )}
                                  
                                  {/* Action Buttons (Overlay) */}
                                  <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30 pointer-events-auto">
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingItem(item);
                                        setIsSettingsModalOpen(true);
                                      }}
                                      className="p-2 bg-white/90 backdrop-blur-md rounded-xl text-slate-600 hover:text-blue-600 transition-all shadow-lg"
                                    >
                                      <Settings size={16} />
                                    </button>
                                    <button 
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setItemToDelete(item);
                                      }}
                                      className="p-2 bg-white/90 backdrop-blur-md rounded-xl text-slate-600 hover:text-red-600 transition-all shadow-lg"
                                    >
                                      <Trash2 size={16} />
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                /* Text Content */
                                <div className="text-center space-y-2 max-w-full px-4">
                                  <h3 className="text-2xl font-black uppercase tracking-tighter text-slate-900 leading-tight group-hover:text-[var(--theme-color)] transition-colors">
                                    {item.name}
                                  </h3>
                                  {item.location && (
                                    <div className="flex items-center justify-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                      <MapPin size={12} />
                                      {item.location}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </Draggable>
                    );
                  })}
                  {provided.placeholder}
                  {items.length === 0 && (
                    <div className="w-full h-[400px] flex flex-col items-center justify-center text-slate-300 gap-4 mx-auto">
                      <div className="opacity-20">{getIcon()}</div>
                      <p className="font-bold uppercase tracking-widest text-xs">Chưa có {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'} nào</p>
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </main>
      </motion.div>

      {/* Diving Focus Transition Overlay */}
      <AnimatePresence>
        {zoomingItemId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] flex items-center justify-center pointer-events-none"
          >
            <motion.div
              layoutId={`thumbnail-${zoomingItemId}`}
              animate={{ 
                width: "100vw", 
                height: "100vh", 
                borderRadius: "0px",
                scale: 1.2,
              }}
              transition={{ 
                type: "spring",
                stiffness: 100,
                damping: 20,
                mass: 1
              }}
              className="bg-white overflow-hidden relative"
            >
              {items.find(i => i.id === zoomingItemId)?.backgroundImageUrl ? (
                <motion.img 
                  initial={{ scale: 1.1 }}
                  animate={{ scale: 1.2 }}
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  src={items.find(i => i.id === zoomingItemId)?.backgroundImageUrl} 
                  className="w-full h-full object-cover opacity-60"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full bg-slate-50" />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/20 to-white" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Settings Modal */}
      {isGlobalSettingsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[120] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-right-4 duration-300 border border-slate-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-slate-50 text-[var(--theme-color)] rounded-2xl border border-slate-100">
                  <Palette size={28} />
                </div>
                <h3 className="font-black text-2xl uppercase tracking-tighter text-slate-900">Cài đặt giao diện</h3>
              </div>
              <button onClick={() => setIsGlobalSettingsModalOpen(false)} className="text-slate-300 hover:text-slate-600 transition-colors">
                <Plus size={32} className="rotate-45" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Logo chính (Header)</label>
                  <div className="relative group h-32 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50">
                    {globalSettings.logoUrl ? (
                      <div className="w-full h-full flex items-center justify-center p-4">
                        <img src={globalSettings.logoUrl} className="h-full w-auto object-contain" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Upload size={24} />
                      </div>
                    )}
                    <label className="absolute inset-0 bg-[var(--theme-color)]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleGlobalFileChange(e, 'logoUrl')} />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white">Thay đổi logo</span>
                    </label>
                  </div>
                  <div className="mt-2">
                    <input 
                      type="text"
                      placeholder="Hoặc nhập URL logo..."
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-bold text-slate-600 focus:outline-none focus:border-[var(--theme-color)] transition-all"
                      value={globalSettings.logoUrl?.startsWith('data:') ? '' : (globalSettings.logoUrl || '')}
                      onChange={(e) => onUpdateGlobalSettings({ logoUrl: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Độ mờ background ({Math.round((globalSettings.backgroundOpacity ?? 0.1) * 100)}%)</label>
                  <input 
                    type="range" 
                    min="0" 
                    max="1" 
                    step="0.01"
                    className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-[var(--theme-color)]"
                    value={globalSettings.backgroundOpacity ?? 0.1}
                    onChange={e => onUpdateGlobalSettings({ backgroundOpacity: parseFloat(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Màu chủ đạo (Gradient)</label>
                  
                  <div className="grid grid-cols-2 gap-4">
                    {/* Color 1 */}
                    <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <label className="text-xs font-bold text-slate-600">Màu bắt đầu</label>
                      <div className="flex items-center gap-3">
                        <input 
                          type="color" 
                          className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                          value={globalSettings.gradientColor1 || globalSettings.primaryColor || "#1e3a8a"}
                          onChange={e => onUpdateGlobalSettings({ gradientColor1: e.target.value, primaryColor: e.target.value })}
                        />
                        <span className="text-xs font-bold text-slate-500 uppercase">{globalSettings.gradientColor1 || globalSettings.primaryColor || "#1e3a8a"}</span>
                      </div>
                      <div className="space-y-1 mt-2">
                        <div className="flex justify-between text-[10px] font-bold text-slate-400">
                          <span>Độ trong suốt</span>
                          <span>{Math.round((globalSettings.gradientOpacity1 ?? 1) * 100)}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" max="1" step="0.01"
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[var(--theme-color)]"
                          value={globalSettings.gradientOpacity1 ?? 1}
                          onChange={e => onUpdateGlobalSettings({ gradientOpacity1: parseFloat(e.target.value) })}
                        />
                      </div>
                    </div>

                    {/* Color 2 */}
                    <div className="space-y-2 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <label className="text-xs font-bold text-slate-600">Màu kết thúc</label>
                      <div className="flex items-center gap-3">
                        <input 
                          type="color" 
                          className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                          value={globalSettings.gradientColor2 || "#2563eb"}
                          onChange={e => onUpdateGlobalSettings({ gradientColor2: e.target.value })}
                        />
                        <span className="text-xs font-bold text-slate-500 uppercase">{globalSettings.gradientColor2 || "#2563eb"}</span>
                      </div>
                      <div className="space-y-1 mt-2">
                        <div className="flex justify-between text-[10px] font-bold text-slate-400">
                          <span>Độ trong suốt</span>
                          <span>{Math.round((globalSettings.gradientOpacity2 ?? 1) * 100)}%</span>
                        </div>
                        <input 
                          type="range" 
                          min="0" max="1" step="0.01"
                          className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[var(--theme-color)]"
                          value={globalSettings.gradientOpacity2 ?? 1}
                          onChange={e => onUpdateGlobalSettings({ gradientOpacity2: parseFloat(e.target.value) })}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Gradient Type */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-600 ml-1">Hình thức Gradient</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'linear', label: 'Linear' },
                        { id: 'radial', label: 'Radial' },
                        { id: 'rectang', label: 'Rectang' },
                        { id: 'path', label: 'Path' }
                      ].map(type => (
                        <button
                          key={type.id}
                          onClick={() => onUpdateGlobalSettings({ gradientType: type.id as any })}
                          className={cn(
                            "py-2 px-1 text-[10px] font-bold uppercase tracking-wider rounded-xl border transition-all",
                            (globalSettings.gradientType || 'linear') === type.id
                              ? "text-white border-transparent shadow-md"
                              : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                          )}
                          style={(globalSettings.gradientType || 'linear') === type.id ? { background: 'var(--theme-gradient)' } : {}}
                        >
                          {type.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Background tổng thể</label>
                  <div className="relative group h-48 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50">
                    {globalSettings.backgroundImageUrl ? (
                      <img src={globalSettings.backgroundImageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Upload size={24} />
                      </div>
                    )}
                    <label className="absolute inset-0 bg-[var(--theme-color)]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleGlobalFileChange(e, 'backgroundImageUrl')} />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white">Thay đổi background</span>
                    </label>
                  </div>
                  <div className="mt-2">
                    <input 
                      type="text"
                      placeholder="Hoặc nhập URL background..."
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-bold text-slate-600 focus:outline-none focus:border-[var(--theme-color)] transition-all"
                      value={globalSettings.backgroundImageUrl?.startsWith('data:') ? '' : (globalSettings.backgroundImageUrl || '')}
                      onChange={(e) => onUpdateGlobalSettings({ backgroundImageUrl: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button 
                onClick={() => setIsGlobalSettingsModalOpen(false)}
                className="px-10 py-4 text-white rounded-2xl font-black hover:opacity-90 shadow-2xl shadow-[var(--theme-color)]/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
              >
                Hoàn tất
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[110] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-md space-y-8 animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100">
                <Trash2 size={28} />
              </div>
              <h3 className="font-black text-2xl uppercase tracking-tighter text-slate-900">Xác nhận xóa</h3>
            </div>
            <p className="text-slate-500 text-sm font-medium leading-relaxed">
              Bạn có chắc chắn muốn xóa {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'} <span className="text-[var(--theme-color)] font-black">"{itemToDelete.name}"</span>? 
              Hành động này không thể hoàn tác và tất cả dữ liệu liên quan sẽ bị xóa.
            </p>
            <div className="flex justify-end gap-4 pt-4">
              <button 
                onClick={() => setItemToDelete(null)} 
                className="px-8 py-4 rounded-2xl border border-slate-200 font-bold text-slate-400 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => {
                  onDelete(itemToDelete.id!);
                  setItemToDelete(null);
                }}
                className="px-10 py-4 bg-red-600 text-white rounded-2xl font-black hover:bg-red-700 shadow-2xl shadow-red-600/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest"
              >
                Xác nhận xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-md space-y-8 animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-slate-50 text-[var(--theme-color)] rounded-2xl border border-slate-100">
                <Plus size={28} />
              </div>
              <h3 className="font-black text-2xl uppercase tracking-tighter text-slate-900">Tạo {type === 'project' ? 'Dự Án' : type === 'package' ? 'Gói Thầu' : 'Hạng Mục'} Mới</h3>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'}</label>
              <input 
                className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 focus:border-[var(--theme-color)]/20 text-sm font-bold text-slate-900 transition-all"
                placeholder={`Nhập tên ${type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'}...`}
                value={newName}
                onChange={e => setNewName(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-4 pt-4">
              <button 
                onClick={() => setIsCreateModalOpen(false)} 
                className="px-8 py-4 rounded-2xl border border-slate-200 font-bold text-slate-400 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={() => { onCreate(newName); setIsCreateModalOpen(false); }}
                className="px-10 py-4 text-white rounded-2xl font-black hover:opacity-90 shadow-2xl shadow-[var(--theme-color)]/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
                disabled={!newName.trim()}
              >
                Xác nhận tạo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Project Modal */}
      {isJoinModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[120] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-md space-y-8 animate-in zoom-in-95 duration-300 border border-slate-100">
            <div className="flex items-center gap-4">
              <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100">
                <Users size={28} />
              </div>
              <h3 className="font-black text-2xl uppercase tracking-tighter text-slate-900">Truy cập dự án</h3>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Nhập mã dự án (Code)</label>
              <input 
                className="w-full p-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500/20 text-center text-xl font-black text-indigo-600 uppercase tracking-[0.2em] placeholder:tracking-normal placeholder:font-bold placeholder:text-sm"
                placeholder="Ví dụ: DA-F4G2H1"
                value={projectJoinCode}
                onChange={e => setProjectJoinCode(e.target.value.toUpperCase())}
                autoFocus
              />
              <p className="text-[10px] text-slate-400 text-center font-medium">Bạn sẽ được thêm vào danh sách thành viên của dự án này sau khi nhập đúng mã.</p>
            </div>
            <div className="flex gap-4 pt-4">
              <button 
                onClick={() => setIsJoinModalOpen(false)} 
                className="flex-1 py-4 rounded-2xl border border-slate-200 font-bold text-slate-400 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Hủy bỏ
              </button>
              <button 
                onClick={async () => {
                  if (!projectJoinCode.trim() || !onJoinProject) return;
                  setIsJoining(true);
                  try {
                    await onJoinProject(projectJoinCode.trim());
                    setIsJoinModalOpen(false);
                  } catch (err) {
                    // Error is handled in App.tsx
                  } finally {
                    setIsJoining(false);
                  }
                }}
                disabled={isJoining || !projectJoinCode.trim()}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 shadow-2xl shadow-indigo-600/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest disabled:opacity-50"
              >
                {isJoining ? "Đang xử lý..." : "Xác nhận"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {isSettingsModalOpen && editingItem && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-2xl space-y-8 animate-in zoom-in-95 duration-300 border border-slate-100 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-slate-50 text-[var(--theme-color)] rounded-2xl border border-slate-100">
                  <Settings size={28} />
                </div>
                <h3 className="font-black text-2xl uppercase tracking-tighter text-slate-900">Cài đặt {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'}</h3>
              </div>
              <button onClick={() => setIsSettingsModalOpen(false)} className="text-slate-300 hover:text-slate-600 transition-colors">
                <Plus size={32} className="rotate-45" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Tên {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'}</label>
                  <input 
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 text-sm font-bold text-slate-900"
                    value={editingItem.name}
                    onChange={e => setEditingItem({ ...editingItem, name: e.target.value })}
                  />
                </div>
                {type === 'project' && (
                  <>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Vị trí (Địa điểm)</label>
                      <input 
                        className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 text-sm font-bold text-slate-900"
                        placeholder="Ví dụ: huyện Long Thành, tỉnh Đồng Nai"
                        value={editingItem.location || ""}
                        onChange={e => setEditingItem({ ...editingItem, location: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Mã dự án (Code truy cập)</label>
                      <div className="flex gap-2">
                        <input 
                          className="flex-1 p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-[var(--theme-color)]/20 text-sm font-bold text-indigo-600 uppercase tracking-widest"
                          placeholder="VD: DA-2024-X1"
                          value={editingItem.projectCode || ""}
                          onChange={e => setEditingItem({ ...editingItem, projectCode: e.target.value.toUpperCase() })}
                        />
                        <button 
                          onClick={() => {
                            const randomShort = Math.random().toString(36).substring(2, 8).toUpperCase();
                            setEditingItem({ ...editingItem, projectCode: `DA-${randomShort}` });
                          }}
                          className="px-4 bg-indigo-50 text-indigo-600 rounded-2xl border border-indigo-100 font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-100 transition-all"
                        >
                          Tạo mã
                        </button>
                      </div>
                      <p className="text-[9px] text-slate-400 ml-1">Mã này dùng để gửi cho người dùng khác truy cập nhanh vào dự án này.</p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <Share2 size={18} className="text-slate-400" />
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cài đặt chia sẻ</label>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'private', label: 'Riêng tư', icon: <Lock size={14} /> },
                          { id: 'shared', label: 'Chia sẻ', icon: <Users size={14} /> },
                          { id: 'public', label: 'Công khai', icon: <Globe size={14} /> }
                        ].map(v => (
                          <button
                            key={v.id}
                            onClick={() => setEditingItem({ ...editingItem, visibility: v.id })}
                            className={cn(
                              "flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all",
                              (editingItem.visibility || 'private') === v.id
                                ? "bg-indigo-50 border-indigo-200 text-indigo-600 shadow-sm"
                                : "bg-white border-slate-100 text-slate-400 hover:bg-slate-50"
                            )}
                          >
                            {v.icon}
                            <span className="text-[10px] font-bold uppercase tracking-tight">{v.label}</span>
                          </button>
                        ))}
                      </div>

                      {editingItem.visibility === 'shared' && (
                        <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
                          <div className="flex gap-2">
                            <input 
                              className="flex-1 p-3 bg-slate-50 border border-slate-100 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500/20 text-xs font-medium"
                              placeholder="Nhập email người nhận..."
                              value={shareEmail}
                              onChange={e => setShareEmail(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && shareEmail.trim()) {
                                  const currentShared = editingItem.sharedWith || [];
                                  if (!currentShared.includes(shareEmail.trim())) {
                                    setEditingItem({ ...editingItem, sharedWith: [...currentShared, shareEmail.trim()] });
                                  }
                                  setShareEmail("");
                                }
                              }}
                            />
                            <button 
                              onClick={() => {
                                if (shareEmail.trim()) {
                                  const currentShared = editingItem.sharedWith || [];
                                  if (!currentShared.includes(shareEmail.trim())) {
                                    setEditingItem({ ...editingItem, sharedWith: [...currentShared, shareEmail.trim()] });
                                  }
                                  setShareEmail("");
                                }
                              }}
                              className="px-4 bg-indigo-600 text-white rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-indigo-700 transition-all active:scale-95"
                            >
                              Thêm
                            </button>
                          </div>
                          
                          <div className="flex flex-wrap gap-2">
                            {(editingItem.sharedWith || []).map((email: string) => (
                              <div key={email} className="flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 group">
                                <span className="text-[10px] font-bold text-slate-600">{email}</span>
                                <button 
                                  onClick={() => {
                                    setEditingItem({ 
                                      ...editingItem, 
                                      sharedWith: (editingItem.sharedWith || []).filter((e: string) => e !== email) 
                                    });
                                  }}
                                  className="text-slate-400 hover:text-red-500 transition-colors"
                                >
                                  <XIcon size={12} />
                                </button>
                              </div>
                            ))}
                            {(editingItem.sharedWith || []).length === 0 && (
                              <p className="text-[10px] text-slate-400 italic">Chưa chia sẻ với ai</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Ảnh nền {type === 'project' ? 'dự án' : type === 'package' ? 'gói thầu' : 'hạng mục'}</label>
                  <div className="relative group h-32 rounded-2xl overflow-hidden border border-slate-100 bg-slate-50">
                    {editingItem.backgroundImageUrl ? (
                      <img src={editingItem.backgroundImageUrl} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300">
                        <Upload size={24} />
                      </div>
                    )}
                    <label className="absolute inset-0 bg-[var(--theme-color)]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer">
                      <input type="file" className="hidden" accept="image/*" onChange={(e) => handleFileChange(e, editingItem.id!, 'backgroundImageUrl')} />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white">Thay đổi ảnh</span>
                    </label>
                  </div>
                  <div className="mt-2">
                    <input 
                      type="text"
                      placeholder="Hoặc nhập URL ảnh nền..."
                      className="w-full px-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px] font-bold text-slate-600 focus:outline-none focus:border-[var(--theme-color)] transition-all"
                      value={editingItem.backgroundImageUrl?.startsWith('data:') ? '' : (editingItem.backgroundImageUrl || '')}
                      onChange={(e) => setEditingItem({ ...editingItem, backgroundImageUrl: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-4 pt-4">
              <button 
                onClick={() => setIsSettingsModalOpen(false)} 
                className="px-8 py-4 rounded-2xl border border-slate-200 font-bold text-slate-400 hover:bg-slate-50 transition-all uppercase text-[10px] tracking-widest"
              >
                Đóng
              </button>
              <button 
                onClick={() => {
                  onUpdate(editingItem.id!, editingItem);
                  setIsSettingsModalOpen(false);
                }}
                className="px-10 py-4 text-white rounded-2xl font-black hover:opacity-90 shadow-2xl shadow-[var(--theme-color)]/20 transition-all active:scale-95 uppercase text-[10px] tracking-widest"
                style={{ background: 'var(--theme-gradient)' }}
              >
                Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
