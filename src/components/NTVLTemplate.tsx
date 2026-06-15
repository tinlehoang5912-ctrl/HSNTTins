import React from "react";
import { ProjectInfo, InspectionRow, Mapping, ChecklistContent } from "../types";
import { format, parseISO } from "date-fns";
import { ChecklistForm } from "./PrintTemplates";

const formatDateVN = (dateStr: string) => {
  if (!dateStr) return { day: "...", month: "...", year: "...." };
  try {
    const date = parseISO(dateStr);
    return {
      day: format(date, "dd"),
      month: format(date, "MM"),
      year: format(date, "yyyy")
    };
  } catch (e) {
    return { day: "...", month: "...", year: "...." };
  }
};

export const RequestForm = ({ 
  projectInfo, 
  row, 
  itemMap,
  zoneMap
}: { 
  projectInfo: ProjectInfo, 
  row: InspectionRow, 
  itemMap?: Mapping,
  zoneMap?: Mapping
}) => {
  const docCode = `${projectInfo.prefix || "PREFIX"}/YCNT/VLDV/MEP/${row.itemCode}/${row.docNumber}`;
  const dateParts = formatDateVN(row.inspectionDate);

  // Format time correctly
  const timeStr = row.inspectionTime || "10:00";
  const [hours, minutes] = timeStr.includes(':') ? timeStr.split(':') : [timeStr, "00"];
  const startHour = hours.padStart(2, '0');
  const startMinute = minutes.padStart(2, '0');
  
  return (
    <div className="print-container font-serif text-[13px] leading-[1.1] text-black bg-white pt-[20mm] pr-[15mm] pb-[20mm] pl-[30mm]">
      <div className="text-center mb-4">
        <div className="font-bold text-[17px] uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div className="font-bold text-[15px]">Độc lập – Tự do – Hạnh Phúc</div>
        <div className="mt-1 border-b border-black w-40 mx-auto"></div>
      </div>

      <div className="text-right mb-2 italic">
        {projectInfo.province || "Long An"}, Ngày {dateParts.day} tháng {dateParts.month} năm {dateParts.year}
      </div>
      
      <h2 className="text-center font-bold text-[18px] uppercase mb-1">PHIẾU YÊU CẦU NGHIỆM THU VẬT LIỆU ĐẦU VÀO</h2>
      <div className="text-center text-[13px] mb-4 uppercase">PHIẾU YÊU CẦU SỐ: {docCode}</div>

      <div className="space-y-1 mb-4 font-bold">
        <div>Dự án: <span className="uppercase">{projectInfo.projectName}</span></div>
        <div>Gói thầu: <span className="font-bold">{projectInfo.packageName}</span></div>
        <div>Địa điểm: <span className="font-bold">{projectInfo.location}</span></div>
        <div>Nhà thầu thi công: <span className="font-bold">{projectInfo.contractor}</span></div>
      </div>

      <div className="space-y-3">
        <div className="flex">
          <span className="font-bold whitespace-nowrap min-w-[80px]">Kính gửi:</span>
          <div className="ml-4 flex flex-col space-y-0.5">
            <span className="font-bold">- Ban quản lý dự án: {projectInfo.bqlda}</span>
            <span className="font-bold">- Tư vấn giám sát: {projectInfo.tvgs}</span>
          </div>
        </div>
        
        <p className="text-justify">
          Sau khi hoàn thành khối lượng công việc, nhà thầu thi công tự kiểm tra đối chiếu với Bản vẽ thiết kế, bản vẽ thiết kế thay đổi được Chủ đầu tư phê duyệt và các tiêu chuẩn, quy chuẩn kỹ thuật áp dụng. Nhà thầu thi công đã tiến hành nghiệm thu nội bộ và khẳng định rằng vật liệu đầu vào sau:
        </p>

        <div className="pl-8 space-y-0.5">
          <div>- Tên vật tư, thiết bị nghiệm thu: <span>{row.customMaterialName || itemMap?.name || row.itemCode}</span></div>
          <div>- Vị trí nghiệm thu: <span>Tại công trường</span></div>
        </div>

        <p className="text-justify">
          Đã đạt yêu cầu chất lượng. Nhà thầu thi công đề nghị Ban quản lý dự án; Tư vấn giám sát tổ chức nghiệm thu nội dung công việc cụ thể như sau:
        </p>

        <div className="space-y-1">
          <div className="font-bold">1. Đối tượng nghiệm thu:</div>
          <div className="pl-8 space-y-0.5">
            <div>- Tên vật tư, thiết bị nghiệm thu: <span>{row.customMaterialName || itemMap?.name || row.itemCode}</span></div>
            <div>- Vị trí nghiệm thu: <span>Tại công trường</span></div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">2. Thời gian nghiệm thu:</div>
          <div className="pl-8">
            Bắt đầu: <span>{startHour} giờ {startMinute} phút</span>, Ngày {dateParts.day} tháng {dateParts.month} năm {dateParts.year}
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">3. Địa điểm nghiệm thu:</div>
          <div className="pl-8 italic">
            Tại dự án: {projectInfo.projectName}, {projectInfo.location}
          </div>
        </div>
      </div>

      <table className="w-full mt-6 border-none text-center font-bold table-fixed signature-table">
        <tbody>
          <tr>
            <td className="w-1/2 border-none"></td>
            <td className="w-1/2 border-none p-1 align-top uppercase">NHÀ THẦU THI CÔNG</td>
          </tr>
          <tr>
            <td className="w-1/2 border-none"></td>
            <td className="w-1/2 border-none p-1 pt-16 align-bottom uppercase">
              {zoneMap?.contractorSigner || row.contractorRep || itemMap?.contractorSigner}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-6 space-y-6">
        <div>Ý kiến phản hồi:</div>
        <div className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <span className="font-bold whitespace-nowrap">• Ban Quản Lý dự án:</span>
              <div className="flex-1 border-b border-dotted border-black mt-4"></div>
            </div>
            <table className="w-full border-none text-center font-bold uppercase table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-1 pt-6">
                    {zoneMap?.clientSigner || row.clientRep || itemMap?.clientSigner}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <span className="font-bold whitespace-nowrap">• Tư vấn giám sát:</span>
              <div className="flex-1 border-b border-dotted border-black mt-4"></div>
            </div>
            <table className="w-full border-none text-center font-bold uppercase table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-1 pt-6">
                    {zoneMap?.tvgsSigner || row.tvgsRep || itemMap?.tvgsSigner}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export const InspectionMinutes = ({ 
  projectInfo, 
  row, 
  itemMap,
  zoneMap
}: { 
  projectInfo: ProjectInfo, 
  row: InspectionRow, 
  itemMap?: Mapping,
  zoneMap?: Mapping
}) => {
  const docCode = `${projectInfo.prefix || "PREFIX"}/BBNT/VLĐV/MEP/${row.itemCode}/${row.docNumber}`;
  const dateParts = formatDateVN(row.inspectionDate);

  // Format time correctly
  const timeStr = row.inspectionTime || "10:00";
  const [hours, minutes] = timeStr.includes(':') ? timeStr.split(':') : [timeStr, "00"];
  const startHour = hours.padStart(2, '0');
  const startMinute = minutes.padStart(2, '0');
  
  // Calculate end time
  let endHour, endMinute;
  if (row.endTime) {
    const endParts = row.endTime.includes(':') ? row.endTime.split(':') : [row.endTime, "00"];
    endHour = endParts[0].padStart(2, '0');
    endMinute = endParts[1].padStart(2, '0');
  } else {
    endHour = String((parseInt(startHour) + 1) % 24).padStart(2, '0');
    endMinute = startMinute;
  }

  return (
    <div className="print-container font-serif text-[13px] leading-[1.1] text-black bg-white pt-[20mm] pr-[15mm] pb-[20mm] pl-[30mm]">
      <div className="text-center mb-4">
        <div className="font-bold text-[17px] uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div className="font-bold text-[15px]">Độc lập-Tự do-Hạnh phúc</div>
        <div className="mt-1 border-b border-black w-40 mx-auto"></div>
      </div>

      <div className="text-right mb-1 italic">
        {projectInfo.province || "Long An"}, Ngày {dateParts.day} tháng {dateParts.month} năm {dateParts.year}
      </div>

      <h2 className="text-center font-bold text-[18px] uppercase mb-1">BIÊN BẢN NGHIỆM THU VẬT LIỆU TRƯỚC KHI ĐƯA VÀO SỬ DỤNG</h2>
      <div className="text-center text-[13px] mb-4">SỐ: {docCode}</div>

      <div className="space-y-1 mb-2 font-bold">
        <div>Dự án: <span className="uppercase font-bold">{projectInfo.projectName}</span></div>
        <div>Gói thầu: <span className="font-bold">{projectInfo.packageName}</span></div>
        <div>Hạng mục: <span className="font-bold">{projectInfo.categoryName}</span></div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <div className="font-bold">1. Đối tượng nghiệm thu:</div>
          <div className="pl-8 space-y-1">
            <div>- Tên vật tư, thiết bị nghiệm thu: <span>{row.customMaterialName || itemMap?.name || row.itemCode}</span></div>
            <div>- Vị trí nghiệm thu: <span>Tại công trường</span></div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">2. Thành phần tham gia nghiệm thu:</div>
          <div className="pl-4 space-y-1.5">
            <div>a) <span className="font-bold">Ban quản lý dự án: {projectInfo.bqlda};</span></div>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.clientSigner || row.clientRep || itemMap?.clientSigner}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Cán bộ Ban quản lý dự án</td>
                </tr>
              </tbody>
            </table>
            <table className="w-full border-none table-fixed pl-8">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top">Ông: ....................................................</td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: ...........................................</td>
                </tr>
              </tbody>
            </table>
            
            <div>b) <span className="font-bold">Tư vấn giám sát: {projectInfo.tvgs};</span></div>
            <table className="w-full border-none table-fixed pl-8">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top">Ông: ....................................................</td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: ...........................................</td>
                </tr>
              </tbody>
            </table>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.tvgsSigner || row.tvgsRep || itemMap?.tvgsSigner}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Cán bộ Tư vấn giám sát</td>
                </tr>
              </tbody>
            </table>
            
            <div>c) <span className="font-bold">Nhà thầu thi công: {projectInfo.contractor}</span></div>
            <table className="w-full border-none table-fixed pl-8">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top">Ông: ....................................................</td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: ...........................................</td>
                </tr>
              </tbody>
            </table>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.contractorSigner || row.contractorRep || itemMap?.contractorSigner}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Giám sát hiện trường</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">3. Thời gian nghiệm thu:</div>
          <div className="pl-8">
            <div>Bắt đầu  : <span>{startHour} giờ {startMinute} phút</span>, Ngày {dateParts.day} tháng {dateParts.month} năm {dateParts.year}</div>
            <div>Kết thúc : <span>{endHour} giờ {endMinute} phút</span>, Ngày {dateParts.day} tháng {dateParts.month} năm {dateParts.year}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">4. Địa điểm nghiệm thu:</div>
          <div className="pl-8 italic">
            Tại dự án: {projectInfo.projectName}, {projectInfo.location}
          </div>
        </div>

        <div className="space-y-4">
          <div className="font-bold">5. Đánh giá vật liệu:</div>
          <div className="pl-4 space-y-4">
            <div className="space-y-2">
              <div className="font-bold">5.1 Về khối lượng:</div>
              <table className="w-full border-collapse border border-black text-[12px] table-fixed">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-black p-1.5 w-10 text-center">STT</th>
                    <th className="border border-black p-1.5 text-center w-[40%]">Tên vật liệu</th>
                    <th className="border border-black p-1.5 text-center w-[20%]">Nhãn hiệu</th>
                    <th className="border border-black p-1.5 w-16 text-center">Số lượng</th>
                    <th className="border border-black p-1.5 w-16 text-center">Đơn vị</th>
                    <th className="border border-black p-1.5 text-center">Ghi chú</th>
                  </tr>
                </thead>
                <tbody>
                  {row.quantityDetails && row.quantityDetails.length > 0 ? (
                    row.quantityDetails.map((detail, idx) => (
                      <tr key={idx}>
                        <td className="border border-black p-1.5 text-center">{idx + 1}</td>
                        <td className="border border-black p-1.5">{detail.name}</td>
                        <td className="border border-black p-1.5">{detail.specification}</td>
                        <td className="border border-black p-1.5 text-center">{detail.quantity}</td>
                        <td className="border border-black p-1.5 text-center">{detail.unit}</td>
                        <td className="border border-black p-1.5">{detail.notes || ""}</td>
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr>
                        <td className="border border-black p-1.5 text-center">1</td>
                        <td className="border border-black p-1.5">{row.customMaterialName || itemMap?.name || row.itemCode}</td>
                        <td className="border border-black p-1.5"></td>
                        <td className="border border-black p-1.5 text-center"></td>
                        <td className="border border-black p-1.5 text-center"></td>
                        <td className="border border-black p-1.5"></td>
                      </tr>
                      {[...Array(2)].map((_, i) => (
                        <tr key={i} className="h-6">
                          <td className="border border-black p-1.5"></td>
                          <td className="border border-black p-1.5"></td>
                          <td className="border border-black p-1.5"></td>
                          <td className="border border-black p-1.5"></td>
                          <td className="border border-black p-1.5"></td>
                          <td className="border border-black p-1.5"></td>
                        </tr>
                      ))}
                    </>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="space-y-1">
              <div className="font-bold">5.2 Chất lượng:</div>
              <div className="pl-8">- Đạt yêu cầu</div>
            </div>
            
            <div className="space-y-1">
              <div className="font-bold">5.3 Hồ sơ nhà thầu cung cấp:</div>
              <div className="pl-8 space-y-1">
                <div>- Biên bản giao hàng: Đầy đủ</div>
                <div>- Kết quả thí nghiệm: Đạt</div>
                <div>- Công bố hợp quy: Căn cứ theo hồ sơ trình duyệt vật liệu đã được ban quản lý dự án chấp thuận</div>
                <div>- CO/CQ: Đầy đủ</div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">6. Kết luận:</div>
          <div className="pl-8">
            - Chấp thuận nghiệm thu vật liệu, đồng ý cho sử dụng trong dự án <span>{projectInfo.projectName}</span>
          </div>
        </div>
      </div>

      <table className="w-full mt-8 border-none text-center font-bold table-fixed signature-table">
        <tbody>
          <tr>
            <td className="w-1/3 border-none p-1 align-top uppercase">Ban quản lý dự án</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">Tư vấn giám sát</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">Nhà thầu thi công</td>
          </tr>
          <tr>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.clientSigner || row.clientRep || itemMap?.clientSigner}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.tvgsSigner || row.tvgsRep || itemMap?.tvgsSigner}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.contractorSigner || row.contractorRep || itemMap?.contractorSigner}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export const NTVLTemplate = ({ 
  projectInfo, 
  row, 
  itemMap,
  zoneMap,
  checklist,
  autoTickPass = false,
  resultColumns = 3
}: { 
  projectInfo: ProjectInfo, 
  row: InspectionRow, 
  itemMap?: Mapping,
  zoneMap?: Mapping,
  checklist?: ChecklistContent,
  autoTickPass?: boolean,
  resultColumns?: 2 | 3
}) => {
  return (
    <div className="space-y-0">
      <div className="break-after-page">
        <RequestForm 
          projectInfo={projectInfo} 
          row={row} 
          itemMap={itemMap} 
          zoneMap={zoneMap}
        />
      </div>
      <div className="break-after-page">
        <InspectionMinutes 
          projectInfo={projectInfo} 
          row={row} 
          itemMap={itemMap} 
          zoneMap={zoneMap}
        />
      </div>
    </div>
  );
};
