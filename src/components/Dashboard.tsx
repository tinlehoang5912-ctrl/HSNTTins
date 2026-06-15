import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { InspectionRow } from "../types";
import { CheckCircle, Clock, AlertCircle, FileText } from "lucide-react";

const COLORS = ["#94a3b8", "#f59e0b", "#1a4a8e", "#e31b23"]; // Nháp, Chờ duyệt, Đã duyệt, Từ chối

export const Dashboard = ({ data }: { data: InspectionRow[] }) => {
  const stats = {
    total: data.length,
    draft: data.filter(r => r.status === "Nháp").length,
    pending: data.filter(r => r.status === "Chờ duyệt").length,
    approved: data.filter(r => r.status === "Đã duyệt").length,
    rejected: data.filter(r => r.status === "Từ chối").length,
  };

  const pieData = [
    { name: "Nháp", value: stats.draft },
    { name: "Chờ duyệt", value: stats.pending },
    { name: "Đã duyệt", value: stats.approved },
    { name: "Từ chối", value: stats.rejected },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard icon={<FileText size={28} className="text-primary" />} label="Tổng hồ sơ" value={stats.total} />
        <StatCard icon={<Clock size={28} className="text-amber-500" />} label="Chờ duyệt" value={stats.pending} />
        <StatCard icon={<CheckCircle size={28} className="text-emerald-500" />} label="Đã duyệt" value={stats.approved} />
        <StatCard icon={<AlertCircle size={28} className="text-accent" />} label="Từ chối" value={stats.rejected} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white/40 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl border border-white/20 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-2 h-full bg-blue-950 opacity-20 group-hover:opacity-100 transition-opacity"></div>
          <h3 className="font-bold text-blue-950 mb-8 text-xl tracking-tight uppercase flex items-center gap-3">
            <div className="w-2 h-6 bg-blue-950 rounded-full"></div>
            Tình trạng hồ sơ
          </h3>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={100}
                  outerRadius={140}
                  paddingAngle={10}
                  dataKey="value"
                  stroke="none"
                  animationBegin={0}
                  animationDuration={1500}
                >
                  {pieData.map((entry, index) => {
                    let color = COLORS[0];
                    if (entry.name === "Chờ duyệt") color = COLORS[1];
                    if (entry.name === "Đã duyệt") color = COLORS[2];
                    if (entry.name === "Từ chối") color = COLORS[3];
                    return <Cell key={`cell-${index}`} fill={color} className="hover:opacity-80 transition-opacity cursor-pointer" />;
                  })}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '24px', 
                    border: 'none', 
                    boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.25)',
                    padding: '16px 24px',
                    fontWeight: 'bold',
                    fontSize: '14px'
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={40}
                  iconType="circle"
                  formatter={(value) => <span className="text-slate-600 font-bold text-xs uppercase tracking-widest ml-2">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white/40 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl border border-white/20 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-2 h-full bg-accent opacity-20 group-hover:opacity-100 transition-opacity"></div>
          <h3 className="font-bold text-blue-950 mb-8 text-xl tracking-tight uppercase flex items-center gap-3">
            <div className="w-2 h-6 bg-accent rounded-full"></div>
            Thống kê chi tiết
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/50 text-slate-400 uppercase text-[10px] font-bold tracking-[0.2em]">
                <tr>
                  <th className="p-5">Trạng thái</th>
                  <th className="p-5 text-center">Số lượng</th>
                  <th className="p-5 text-right">Tỷ lệ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pieData.map((d, i) => {
                  let color = COLORS[0];
                  if (d.name === "Chờ duyệt") color = COLORS[1];
                  if (d.name === "Đã duyệt") color = COLORS[2];
                  if (d.name === "Từ chối") color = COLORS[3];
                  return (
                    <tr key={i} className="hover:bg-slate-50/50 transition-all duration-300 group/row">
                      <td className="p-5 flex items-center gap-4 font-bold text-slate-700">
                        <div className="w-4 h-4 rounded-full shadow-lg ring-4 ring-white" style={{ backgroundColor: color }}></div>
                        <span className="group-hover/row:translate-x-1 transition-transform">{d.name}</span>
                      </td>
                      <td className="p-5 font-mono text-center font-bold text-slate-600 text-lg">{d.value}</td>
                      <td className="p-5 font-mono text-right text-slate-400 font-bold">
                        <span className="bg-slate-100 px-3 py-1 rounded-full text-[11px]">
                          {stats.total > 0 ? ((d.value / stats.total) * 100).toFixed(1) : 0}%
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

const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: number }) => (
  <div className="bg-white/40 backdrop-blur-xl p-10 rounded-[2.5rem] shadow-xl border border-white/20 flex items-center gap-8 hover:shadow-blue-950/10 transition-all hover:-translate-y-2 group relative overflow-hidden">
    <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-white/20 rounded-full transition-transform duration-700 opacity-50"></div>
    <div className="p-5 bg-white/30 rounded-3xl group-hover:bg-blue-950/10 transition-all duration-500 relative z-10 shadow-inner">{icon}</div>
    <div className="relative z-10">
      <p className="text-[11px] font-bold text-blue-950/40 uppercase tracking-[0.25em] mb-2">{label}</p>
      <p className="text-4xl font-bold text-blue-950 tracking-tighter">{value}</p>
    </div>
  </div>
);
