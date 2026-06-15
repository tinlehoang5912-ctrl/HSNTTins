import * as React from "react";
import { useState } from "react";
import { QuantityItem } from "../types";
import { Plus, Trash2, Save, X } from "lucide-react";
import { cn } from "../lib/utils";

interface QuantityTableProps {
  items: QuantityItem[];
  onChange: (items: QuantityItem[]) => void;
}

export const QuantityTable = ({ items = [], onChange }: QuantityTableProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<QuantityItem | null>(null);

  const handleAdd = () => {
    const newItem: QuantityItem = {
      id: crypto.randomUUID(),
      name: "",
      specification: "",
      unit: "",
      quantity: 0,
      notes: ""
    };
    const newItems = [...items, newItem];
    onChange(newItems);
    setEditingId(newItem.id);
    setEditForm(newItem);
  };

  const handleRemove = (id: string) => {
    const newItems = items.filter(item => item.id !== id);
    onChange(newItems);
  };

  const handleEdit = (item: QuantityItem) => {
    setEditingId(item.id);
    setEditForm({ ...item });
  };

  const handleSave = () => {
    if (!editForm) return;
    const newItems = items.map(item => item.id === editForm.id ? editForm : item);
    onChange(newItems);
    setEditingId(null);
    setEditForm(null);
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditForm(null);
  };

  return (
    <div className="bg-white/40 backdrop-blur-xl rounded-xl border border-white/20 overflow-hidden shadow-xl animate-in fade-in slide-in-from-top-2 duration-300">
      <div className="p-3 bg-white/30 border-b border-white/20 flex justify-between items-center">
        <h4 className="text-[10px] font-bold uppercase tracking-widest text-blue-950/60">Bảng Khối Lượng Vật Tư Chi Tiết</h4>
        <button 
          onClick={handleAdd}
          className="flex items-center gap-1.5 px-3 py-1 bg-blue-950 text-white rounded-lg text-[10px] font-bold uppercase tracking-widest hover:bg-blue-900 transition-all active:scale-95 shadow-sm"
        >
          <Plus size={14} /> Thêm Vật Tư
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-white/20 text-blue-950/40 uppercase text-[9px] font-bold tracking-widest border-b border-white/20">
              <th className="p-3 border-r border-white/20 w-10 text-center">STT</th>
              <th className="p-3 border-r border-white/20">Tên & Quy Cách</th>
              <th className="p-3 border-r border-white/20">Nhãn Hiệu</th>
              <th className="p-3 border-r border-white/20 w-20">ĐVT</th>
              <th className="p-3 border-r border-white/20 w-20 text-center">Số Lượng</th>
              <th className="p-3 border-r border-white/20">Ghi Chú</th>
              <th className="p-3 w-20 text-center">Thao Tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {items.map((item, idx) => (
              <tr key={item.id || `qty-item-${idx}`} className="hover:bg-white/20 transition-colors group">
                <td className="p-3 border-r border-white/20 text-center text-blue-950/30 font-bold">{idx + 1}</td>
                {editingId === item.id ? (
                  <>
                    <td className="p-2 border-r">
                      <input 
                        className="w-full p-1.5 bg-white border border-primary/30 rounded focus:ring-1 focus:ring-primary outline-none"
                        value={editForm?.name || ""}
                        onChange={e => setEditForm(prev => prev ? { ...prev, name: e.target.value } : null)}
                        placeholder="Tên & Quy cách..."
                        autoFocus
                      />
                    </td>
                    <td className="p-2 border-r">
                      <input 
                        className="w-full p-1.5 bg-white border border-primary/30 rounded focus:ring-1 focus:ring-primary outline-none"
                        value={editForm?.specification || ""}
                        onChange={e => setEditForm(prev => prev ? { ...prev, specification: e.target.value } : null)}
                        placeholder="Nhãn hiệu..."
                      />
                    </td>
                    <td className="p-2 border-r">
                      <input 
                        className="w-full p-1.5 bg-white border border-primary/30 rounded focus:ring-1 focus:ring-primary outline-none"
                        value={editForm?.unit || ""}
                        onChange={e => setEditForm(prev => prev ? { ...prev, unit: e.target.value } : null)}
                        placeholder="ĐVT..."
                      />
                    </td>
                    <td className="p-2 border-r">
                      <input 
                        type="number"
                        className="w-full p-1.5 bg-white border border-primary/30 rounded focus:ring-1 focus:ring-primary outline-none text-center"
                        value={editForm?.quantity || 0}
                        onChange={e => setEditForm(prev => prev ? { ...prev, quantity: parseFloat(e.target.value) || 0 } : null)}
                      />
                    </td>
                    <td className="p-2 border-r">
                      <input 
                        className="w-full p-1.5 bg-white border border-primary/30 rounded focus:ring-1 focus:ring-primary outline-none"
                        value={editForm?.notes || ""}
                        onChange={e => setEditForm(prev => prev ? { ...prev, notes: e.target.value } : null)}
                        placeholder="Ghi chú..."
                      />
                    </td>
                    <td className="p-2 flex items-center justify-center gap-1">
                      <button onClick={handleSave} className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-all">
                        <Save size={14} />
                      </button>
                      <button onClick={handleCancel} className="p-1.5 bg-slate-50 text-slate-400 rounded-lg hover:bg-slate-100 transition-all">
                        <X size={14} />
                      </button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="p-3 border-r font-medium text-slate-700">{item.name || "---"}</td>
                    <td className="p-3 border-r text-slate-500">{item.specification || "---"}</td>
                    <td className="p-3 border-r text-slate-500">{item.unit || "---"}</td>
                    <td className="p-3 border-r text-center font-bold text-primary">{item.quantity}</td>
                    <td className="p-3 border-r text-slate-400 italic">{item.notes || ""}</td>
                    <td className="p-3 flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(item)}
                        className="p-1.5 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
                      >
                        <Plus size={14} className="rotate-45" /> {/* Using Plus rotated as a simple edit icon or just use edit icon if available */}
                      </button>
                      <button 
                        onClick={() => handleRemove(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </>
                )}
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-300 italic">
                  Chưa có danh sách vật tư. Nhấn "Thêm Vật Tư" để bắt đầu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
