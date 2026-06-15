import React from "react";
import { cn } from "../lib/utils";
import { ProjectInfo, InspectionRow, Mapping, ChecklistContent } from "../types";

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
  const [year, month, day] = row.inspectionDate.split('-');
  const docCode = `${projectInfo.prefix || "PREFIX"}/YCNT/CV/MEP/${row.itemCode}/${row.zoneCode}/${row.docNumber}`;
  
  // Format time correctly
  const timeStr = row.inspectionTime || "09:00";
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

  const zoneString = [zoneMap?.name, row.subZone, row.areaName].filter(Boolean).join(" - ");

  return (
    <div className="print-container font-serif text-[13px] leading-[1.1] text-black pt-[15mm] pr-[15mm] pb-[15mm] pl-[25mm]">
      <div className="text-center font-bold mb-1">
        <div className="text-[15px]">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div className="text-[15px]">Độc lập – Tự do – Hạnh Phúc</div>
        <div className="text-[12px]">----------------o0o----------------</div>
      </div>
      <div className="text-right mb-2 italic">
        {projectInfo.province || "Tây Ninh"}, Ngày {day} Tháng {month} Năm {year}
      </div>
      
      <h2 className="text-center font-bold text-[18px] uppercase mb-1">PHIẾU YÊU CẦU NGHIỆM THU CÔNG VIỆC XÂY DỰNG</h2>
      <div className="text-center text-[13px] mb-4">SỐ: {docCode}</div>

      <div className="space-y-0.5 mb-4">
        <div><span className="font-bold">Dự án:</span> <span className="font-bold">{projectInfo.projectName}</span></div>
        <div><span className="font-bold">Gói thầu:</span> <span className="font-bold">{projectInfo.packageName}</span></div>
        <div><span className="font-bold">Hạng mục:</span> <span className="font-bold">{projectInfo.categoryName}</span></div>
        <div><span className="font-bold">Địa điểm:</span> <span className="font-bold">{projectInfo.location}</span></div>
        <div><span className="font-bold">Nhà thầu thi công:</span> <span className="font-bold">{projectInfo.contractor}</span></div>
      </div>

      <div className="space-y-2">
        <div className="flex">
          <span className="font-bold whitespace-nowrap">Kính gửi:</span>
          <div className="ml-4 flex flex-col space-y-2">
            <span className="font-bold">- {projectInfo.bqlda}</span>
            <span className="font-bold">- {projectInfo.tvgs}</span>
          </div>
        </div>
        
        <p className="text-justify indent-8">
          Sau khi hoàn thành khối lượng công việc tự kiểm tra đối chiếu với Bản vẽ thiết kế, bản vẽ thiết kế thay đổi được duyệt 
          Chủ đầu tư phê duyệt và các tiêu chuẩn, quy chuẩn kỹ thuật áp dụng. Đơn vị thi công đã tiến hành nghiệm thu nội bộ và 
          khẳng định rằng công việc thi công sau:
        </p>

        <div className="mt-2">
          Nghiệm thu {itemMap?.name}
        </div>
        <div className="flex gap-2">
          <span>- Vị trí nghiệm thu:</span>
          <span>{zoneString}</span>
        </div>

        <p className="text-justify indent-8">
          Đã đạt yêu cầu chất lượng. Nhà thầu thi công đề nghị Ban quản lý dự án; Tư vấn giám sát tổ chức nghiệm thu nội 
           dung công việc cụ thể như sau:
        </p>

        <div className="space-y-1">
          <div className="font-bold">1. Đối tượng nghiệm thu:</div>
          <div className="pl-4">Nghiệm thu {itemMap?.name}</div>
          <div className="flex gap-2 pl-4">
            <span>- Vị trí nghiệm thu:</span>
            <span>{zoneString}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">2. Thời gian nghiệm thu:</div>
          <div className="pl-4 grid grid-cols-1">
            <div><span>Bắt đầu:</span> {startHour} giờ {startMinute} phút, Ngày {day} Tháng {month} Năm {year}</div>
            <div><span>Kết thúc:</span> {endHour} giờ {endMinute} phút, Ngày {day} Tháng {month} Năm {year}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">3. Địa điểm nghiệm thu:</div>
          <div className="pl-4 italic">Tại dự án: {projectInfo.projectName}, {projectInfo.location}</div>
        </div>
      </div>

      <table className="w-full mt-6 border-none text-center font-bold table-fixed">
        <tbody>
          <tr>
            <td className="w-1/2 border-none p-1"></td>
            <td className="w-1/2 border-none p-1 align-top uppercase">NHÀ THẦU THI CÔNG</td>
          </tr>
          <tr>
            <td className="w-1/2 border-none p-1"></td>
            <td className="w-1/2 border-none p-1 pt-10 align-bottom uppercase">
              {zoneMap?.contractorSigner || row.contractorRep}
            </td>
          </tr>
        </tbody>
      </table>

      <div className="mt-4 space-y-2 text-[13px]">
        <div>Ý kiến phản hồi:</div>
        <div className="flex items-start gap-2">
          <span>• BQLDA:</span>
          <div className="flex-1 border-b border-dotted border-black mt-3"></div>
        </div>
        <table className="w-full border-none text-center font-bold uppercase table-fixed">
          <tbody>
            <tr>
              <td className="border-none p-1 pt-6">
                {zoneMap?.clientSigner || row.clientRep}
              </td>
            </tr>
          </tbody>
        </table>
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
  const [year, month, day] = row.inspectionDate.split('-');
  const docCode = `${projectInfo.prefix || "PREFIX"}/BBNT/CV/MEP/${row.itemCode}/${row.zoneCode}/${row.docNumber}`;
  const zoneString = [zoneMap?.name, row.subZone, row.areaName].filter(Boolean).join(" - ");

  return (
    <div className="print-container font-serif text-[13px] leading-[1.1] text-black pt-[20mm] pr-[15mm] pb-[20mm] pl-[30mm]">
      <div className="text-center font-bold mb-1">
        <div className="text-[17px]">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div className="text-[15px]">Độc lập - Tự do - Hạnh phúc</div>
        <div className="mt-1 border-b border-black w-40 mx-auto"></div>
      </div>
      <div className="text-right mb-1 italic text-[13px]">
        {projectInfo.province || "Tây Ninh"}, Ngày {day} Tháng {month} Năm {year}
      </div>

      <h2 className="text-center font-bold text-[18px] uppercase mb-0.5 mt-4">BIÊN BẢN NGHIỆM THU CÔNG VIỆC XÂY DỰNG</h2>
      <div className="text-center text-[13px] mb-4">SỐ: {docCode}</div>

      <div className="space-y-1 mb-4">
        <div><span className="font-bold">Dự án:</span> <span className="font-bold">{projectInfo.projectName}</span></div>
        <div><span className="font-bold">Gói thầu:</span> <span className="font-bold">{projectInfo.packageName}</span></div>
        <div><span className="font-bold">Hạng mục:</span> <span className="font-bold">{projectInfo.categoryName}</span></div>
        <div><span className="font-bold">Nhà thầu thi công:</span> <span className="font-bold">{projectInfo.contractor}</span></div>
      </div>

      <div className="space-y-4">
        <div className="space-y-1">
          <div className="font-bold">1. Đối tượng nghiệm thu:</div>
          <div className="pl-4">Nghiệm thu {itemMap?.name}</div>
          <div className="flex gap-2 pl-4">
            <span>- Vị trí nghiệm thu:</span>
            <span>{zoneString}</span>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">2. Thành phần tham gia nghiệm thu:</div>
          <div className="pl-4 space-y-1">
            <div>a) <span className="font-bold uppercase">BAN QUẢN LÝ DỰ ÁN</span></div>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.clientSigner || row.clientRep}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Cán bộ BQLDA</td>
                </tr>
              </tbody>
            </table>
            <div>b) <span className="font-bold uppercase">TƯ VẤN GIÁM SÁT</span></div>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.tvgsSigner || row.tvgsRep}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Cán bộ TVGS</td>
                </tr>
              </tbody>
            </table>
            <div>c) <span className="font-bold uppercase">NHÀ THẦU THI CÔNG</span></div>
            <table className="w-full border-none table-fixed">
              <tbody>
                <tr>
                  <td className="w-1/2 border-none p-0 align-top pl-8">Ông: <span className="font-bold uppercase">{zoneMap?.contractorSigner || row.contractorRep}</span></td>
                  <td className="w-1/2 border-none p-0 align-top">Chức vụ: Cán bộ kỹ thuật</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">3. Thời gian nghiệm thu:</div>
          <div className="pl-4">
            <div><span>Bắt đầu:</span> 09 giờ 30 phút, Ngày {day} Tháng {month} Năm {year}</div>
            <div><span>Kết thúc:</span> 10 giờ 30 phút, Ngày {day} Tháng {month} Năm {year}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">4. Địa điểm nghiệm thu:</div>
          <div className="pl-4">Tại dự án: {projectInfo.projectName}, {projectInfo.location}</div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">5. Đánh giá công việc xây dựng đã thực hiện:</div>
          <div className="pl-4 space-y-1">
            <div className="font-bold">a) Căn cứ nghiệm thu</div>
            <div className="text-[12px] pl-4">- Hồ sơ thiết kế bản vẽ thi công đã được phê duyệt và các thay đổi được chấp thuận.</div>
            <div className="text-[12px] pl-4">- Phiếu yêu cầu nghiệm thu của nhà thầu.</div>
            <div className="text-[12px] pl-4">- Quy trình, tiêu chuẩn kỹ thuật áp dụng: {itemMap?.standard || "TCVN"}</div>
            
            <div className="font-bold">b) Về chất lượng công việc xây dựng</div>
            <div className="pl-4">- Đạt yêu cầu chất lượng.</div>
            <div className="font-bold">c) Các ý kiến khác nếu có</div>
            <div className="pl-4">- Không.</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">6. Kết luận:</div>
          <div className="pl-4 space-y-3 mt-2">
            <table className="w-[500px] border-none table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-0 align-middle">- Đồng ý nghiệm thu, cho chuyển qua công việc tiếp theo</td>
                  <td className="border-none w-10 p-0 align-middle text-right">
                    <div className="inline-block w-4 h-4 border border-black mb-1 text-center font-bold leading-4">✓</div>
                  </td>
                </tr>
              </tbody>
            </table>
            <table className="w-[500px] border-none table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-0 align-middle">- Không đồng ý nghiệm thu</td>
                  <td className="border-none w-10 p-0 align-middle text-right">
                    <div className="inline-block w-4 h-4 border border-black mb-1"></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <table className="w-full mt-8 border-none text-center font-bold table-fixed signature-table">
        <tbody>
          <tr>
            <td className="w-1/3 border-none p-1 align-top uppercase">BAN QUẢN LÝ DỰ ÁN</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">TƯ VẤN GIÁM SÁT</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">NHÀ THẦU THI CÔNG</td>
          </tr>
          <tr>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="space-y-1">
                <div className="uppercase">{zoneMap?.clientSigner || row.clientRep}</div>
                <div className="text-[10px] font-normal italic">Ngày {day} Tháng {month} Năm {year}</div>
              </div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="space-y-1">
                <div className="uppercase">{zoneMap?.tvgsSigner || row.tvgsRep}</div>
                <div className="text-[10px] font-normal italic">Ngày {day} Tháng {month} Năm {year}</div>
              </div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="space-y-1">
                <div className="uppercase">{zoneMap?.contractorSigner || row.contractorRep}</div>
                <div className="text-[10px] font-normal italic">Ngày {day} Tháng {month} Năm {year}</div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export const InspectionMinutesV2 = ({ 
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
  const [year, month, day] = row.inspectionDate.split('-');
  const docCode = `${projectInfo.prefix || "PREFIX"}/BBNT/CV/MEP/${row.itemCode}/${row.zoneCode}/${row.docNumber}`;

  // Format time correctly
  const timeStr = row.inspectionTime || "09:00";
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

  const zoneString = [zoneMap?.name, row.subZone, row.areaName].filter(Boolean).join(" - ");

  return (
    <div className="print-container font-serif text-[13px] leading-[1.1] text-black pt-[15mm] pr-[15mm] pb-[15mm] pl-[25mm]">
      <div className="text-center font-bold mb-1">
        <div className="text-[15px]">CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div className="text-[15px]">Độc lập – Tự do – Hạnh Phúc</div>
        <div className="text-[12px]">----------------o0o----------------</div>
      </div>
      <div className="text-right mb-2 italic">
        {projectInfo.province || "Tây Ninh"}, ngày {day} tháng {month} năm {year}
      </div>

      <h2 className="text-center font-bold text-[18px] uppercase mb-1">BIÊN BẢN NGHIỆM THU CÔNG VIỆC XÂY DỰNG</h2>
      <div className="text-center text-[13px] mb-4">Số : {docCode}</div>

      <div className="space-y-1 mb-4">
        <div><span className="font-bold">Dự án:</span> <span className="font-bold">{projectInfo.projectName}</span></div>
        <div><span className="font-bold">Gói thầu:</span> <span className="font-bold">{projectInfo.packageName}</span></div>
        <div><span className="font-bold">Hạng mục:</span> <span className="font-bold">{projectInfo.categoryName}</span></div>
      </div>

      <div className="space-y-3">
        <div className="space-y-1">
          <div className="font-bold">1. Đối tượng nghiệm thu:</div>
          <div className="pl-4">Nghiệm thu {itemMap?.name}</div>
          <div className="flex gap-2 pl-4">
            <span>- Vị trí nghiệm thu :</span>
            <span>{zoneString}</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-bold">2. Thành phần tham gia nghiệm thu :</div>
          <div className="pl-4 space-y-2">
            <div>
              <div className="font-bold">a) Ban quản lý dự án: <span className="font-normal">{projectInfo.investor}</span></div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: <span className="font-bold">{zoneMap?.clientSigner || row.clientRep}</span></span>
                <span>- Chức vụ: Cán bộ Ban QLDA</span>
              </div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: ....................................................</span>
                <span>- Chức vụ: ...........................................</span>
              </div>
            </div>
            <div>
              <div className="font-bold">b) Tư vấn giám sát: <span className="font-normal">{projectInfo.tvgs}</span></div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: ....................................................</span>
                <span>- Chức vụ: ...........................................</span>
              </div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: <span className="font-bold">{zoneMap?.tvgsSigner || row.tvgsRep}</span></span>
                <span>- Chức vụ: Cán bộ TVGS</span>
              </div>
            </div>
            <div>
              <div className="font-bold">c) Nhà thầu thi công: <span className="font-normal">{projectInfo.contractor}</span></div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: ....................................................</span>
                <span>- Chức vụ: ...........................................</span>
              </div>
              <div className="pl-8 mt-1 flex">
                <span className="w-[320px] shrink-0">Ông/Bà: <span className="font-bold">{zoneMap?.contractorSigner || row.contractorRep}</span></span>
                <span>- Chức vụ: Cán bộ kỹ thuật</span>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">3. Thời gian nghiệm thu:</div>
          <div className="pl-8">
            <div>Bắt đầu: {startHour} giờ {startMinute} phút, ngày {day} tháng {month} năm {year}</div>
            <div>Kết thúc: {endHour} giờ {endMinute} phút, ngày {day} tháng {month} năm {year}</div>
          </div>
        </div>

        <div className="space-y-1">
          <div className="font-bold">4. Địa điểm nghiệm thu:</div>
          <div className="pl-8">Tại dự án: {projectInfo.projectName}</div>
        </div>

        <div className="space-y-2">
          <div className="font-bold">5. Kết luận:</div>
          <div className="pl-8 space-y-2">
            <table className="w-[550px] border-none table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-0 align-middle">- Đồng ý nghiệm thu, cho chuyển qua công việc tiếp theo</td>
                  <td className="border-none w-8 p-0 align-middle text-right">
                    <div className="inline-block w-5 h-5 border border-black text-center font-bold leading-5 mb-1">✓</div>
                  </td>
                </tr>
              </tbody>
            </table>
            <table className="w-[550px] border-none table-fixed">
              <tbody>
                <tr>
                  <td className="border-none p-0 align-middle">- Không đồng ý nghiệm thu</td>
                  <td className="border-none w-8 p-0 align-middle text-right">
                    <div className="inline-block w-5 h-5 border border-black mb-1"></div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <table className="w-full mt-4 border-none text-center font-bold table-fixed">
        <tbody>
          <tr>
            <td className="w-1/3 border-none p-1 align-top">BAN QUẢN LÝ DỰ ÁN</td>
            <td className="w-1/3 border-none p-1 align-top">TƯ VẤN GIÁM SÁT</td>
            <td className="w-1/3 border-none p-1 align-top">NHÀ THẦU THI CÔNG</td>
          </tr>
          <tr>
            <td className="w-1/3 border-none p-1 pt-10 align-bottom text-center">
              <div className="uppercase">{zoneMap?.clientSigner || row.clientRep}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-10 align-bottom text-center">
              <div className="uppercase">{zoneMap?.tvgsSigner || row.tvgsRep}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-10 align-bottom text-center">
              <div className="uppercase">{zoneMap?.contractorSigner || row.contractorRep}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export const ChecklistForm = ({ 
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
  const docCode = `${projectInfo.prefix || "PREFIX"}/BBKT/CV/MEP/${row.itemCode}/${row.zoneCode}/${row.docNumber}`;
  const zoneString = [zoneMap?.name, row.subZone, row.areaName].filter(Boolean).join(" - ");

  return (
    <div className="print-container font-serif text-[11px] leading-[1.1] text-black pt-[20mm] pr-[15mm] pb-[20mm] pl-[30mm]">
      <table className="w-full border-collapse border border-black mb-2 text-left table-fixed">
        <tbody>
          <tr>
            <td colSpan={7} className="w-[58%] p-1.5 border border-black align-top">
              <div className="space-y-1">
                <div>- <span className="font-bold">Ban quản lý dự án:</span> {projectInfo.bqlda}</div>
                <div>- <span className="font-bold">Tư vấn giám sát:</span> {projectInfo.tvgs}</div>
              </div>
            </td>
            <td colSpan={5} className="w-[42%] p-1.5 border border-black text-center align-middle">
              <div className="font-bold text-[12px] leading-tight">BIÊN BẢN KIỂM TRA CÔNG VIỆC THI CÔNG</div>
              <div className="font-bold uppercase mt-1">SỐ: {docCode}</div>
            </td>
          </tr>
          <tr>
            <td colSpan={7} className="w-[58%] p-1.5 border border-black align-top">
              <div className="space-y-1">
                <div><span className="font-bold">Dự án:</span> {projectInfo.projectName}</div>
                <div><span className="font-bold">Gói thầu:</span> {projectInfo.packageName}</div>
              </div>
            </td>
            <td colSpan={4} className="w-[34%] p-1.5 border border-black text-center align-middle uppercase font-bold text-[10px]">
              <div>TÊN CÔNG VIỆC XÂY DỰNG:</div>
              <div className="mt-1">{itemMap?.name}</div>
            </td>
            <td colSpan={1} className="w-[8%] p-1.5 border border-black text-center align-middle">
              <div>Trang: 01/01</div>
            </td>
          </tr>
          <tr>
            <td colSpan={4} className="w-[33.33%] p-1.5 border border-black font-bold align-top">Đối tượng nghiệm thu:</td>
            <td colSpan={8} className="w-[66.67%] p-1.5 border border-black align-top">
              <div>Nghiệm thu {itemMap?.name}</div>
              <div className="mt-1">{zoneString}</div>
            </td>
          </tr>
          <tr>
            <td colSpan={4} className="w-[33.33%] p-1.5 border border-black font-bold align-top">Địa điểm nghiệm thu:</td>
            <td colSpan={8} className="w-[66.67%] p-1.5 border border-black align-top">{projectInfo.location}</td>
          </tr>
          <tr>
            <td colSpan={4} className="w-[33.33%] p-1.5 border border-black font-bold align-top">Bản vẽ đối tượng:</td>
            <td colSpan={8} className="w-[66.67%] p-1.5 border border-black align-top">{row.drawingCode || "..."}</td>
          </tr>
          <tr>
            <td colSpan={4} className="w-[33.33%] p-1.5 border border-black font-bold align-top">Nhà thầu thi công:</td>
            <td colSpan={8} className="w-[66.67%] p-1.5 border border-black align-top">{projectInfo.contractor}</td>
          </tr>
          <tr>
            <td colSpan={4} className="w-[33.33%] p-1.5 border border-black font-bold align-top">Ngày nghiệm thu:</td>
            <td colSpan={8} className="w-[66.67%] p-1.5 border border-black align-top">
              Ngày {row.inspectionDate.split('-')[2]} Tháng {row.inspectionDate.split('-')[1]} Năm {row.inspectionDate.split('-')[0]}
            </td>
          </tr>
        </tbody>
      </table>

      <h3 className="text-center font-bold text-[13px] uppercase mb-1 mt-4">NỘI DUNG KIỂM TRA</h3>
      
      <table className="w-full border-collapse border border-black text-center mb-6 table-fixed">
        <thead className="bg-[#f2f2f2] font-bold">
          <tr>
            <th className="border border-black p-1.5 w-10">STT</th>
            <th className="border border-black p-1.5">Công tác kiểm tra</th>
            <th className="border border-black p-1.5">Cơ sở kiểm tra</th>
            <th className="border border-black p-1.5">Phương pháp kiểm tra</th>
            <th className="border border-black p-0 min-w-[120px]">
              <div className="p-1 border-b border-black">Kết quả kiểm tra</div>
              <table className="w-full border-none table-fixed">
                <tbody>
                  <tr>
                    {resultColumns === 3 && <td className="w-1/3 p-1 border-none border-r border-black font-normal text-[9px]">K.Áp dụng</td>}
                    <td className="w-1/3 p-1 border-none border-r border-black font-normal text-[9px]">Đạt</td>
                    <td className="w-1/3 p-1 border-none font-normal text-[9px]">K.Đạt</td>
                  </tr>
                </tbody>
              </table>
            </th>
          </tr>
        </thead>
        <tbody>
          {(checklist?.contents || []).filter(item => item.task && item.task.trim() !== "").map((item, i, filteredList) => {
            const totalRows = filteredList.length;
            return (
              <tr key={i}>
                <td className="border border-black p-1.5 text-center">{i + 1}</td>
                <td className="border border-black p-1.5 text-left">{item.task}</td>
                {i === 0 && (
                  <td className="border border-black p-1.5 text-[9px] align-middle" rowSpan={totalRows}>
                    <div className="text-center space-y-1">
                      <div>Hồ sơ thiết kế bản vẽ thi công.</div>
                      <div>Chỉ dẫn kỹ thuật.</div>
                      <div>Hồ sơ nghiệm thu vật liệu đầu vào.</div>
                      <div>Bản vẽ shop được duyệt.</div>
                      <div>Biện pháp thi công.</div>
                    </div>
                  </td>
                )}
                <td className="border border-black p-1.5 text-[9px] text-left">{item.method || ""}</td>
                <td className="border border-black p-0">
                  <table className="w-full h-full border-none table-fixed">
                    <tbody>
                      <tr>
                        {resultColumns === 3 && <td className="w-1/3 border-none border-r border-black h-8"></td>}
                        <td className="w-1/3 border-none border-r border-black h-8 font-bold text-[14px] text-center">
                          {autoTickPass && "✓"}
                        </td>
                        <td className="w-1/3 border-none h-8"></td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className="space-y-1 mb-6">
        <div className="flex gap-16">
          <div className="font-bold">Kết luận:</div>
          <div className="flex items-center gap-2">
            <div className="font-bold">Đạt</div>
            <div className="w-4 h-4 border border-black flex items-center justify-center">
              {autoTickPass && <span className="text-[12px] font-bold">✓</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="font-bold">Không đạt</div>
            <div className="w-4 h-4 border border-black"></div>
          </div>
        </div>
      </div>

      <table className="w-full border-none text-center font-bold table-fixed mt-4 signature-table">
        <tbody>
          <tr>
            <td className="w-1/3 border-none p-1 align-top uppercase">BAN QUẢN LÝ DỰ ÁN</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">TƯ VẤN GIÁM SÁT</td>
            <td className="w-1/3 border-none p-1 align-top uppercase">NHÀ THẦU THI CÔNG</td>
          </tr>
          <tr>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.clientSigner || row.clientRep}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.tvgsSigner || row.tvgsRep}</div>
            </td>
            <td className="w-1/3 border-none p-1 pt-16 align-bottom">
              <div className="uppercase">{zoneMap?.contractorSigner || row.contractorRep}</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

export const CoverTemplate = ({ 
  projectInfo, 
  module,
  projectThumbnail
}: { 
  projectInfo: ProjectInfo, 
  module: "work" | "material",
  projectThumbnail?: string
}) => {
  const currentYear = new Date().getFullYear();
  const title = "HỒ SƠ QUẢN LÝ CHẤT LƯỢNG";
  const subtitle = module === "work" ? "HỒ SƠ NGHIỆM THU CÔNG VIỆC" : "HỒ SƠ NGHIỆM THU VẬT LIỆU";

  return (
    <div className="print-container font-serif text-black p-0 m-0 flex flex-col h-[297mm] w-[210mm] border-[10px] border-double border-black box-border">
      <div className="flex-1 flex flex-col p-12">
        {/* Header Logos */}
        <div className="flex justify-between items-start mb-12">
          <div className="w-32">
            {projectInfo.clientLogoUrl && <img src={projectInfo.clientLogoUrl} alt="Client Logo" className="max-h-16 w-auto object-contain" referrerPolicy="no-referrer" />}
          </div>
          <div className="text-center flex-1 px-4">
            <div className="font-bold text-[14px] uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
            <div className="font-bold text-[14px] uppercase">Độc lập - Tự do - Hạnh phúc</div>
            <div className="mt-1 border-b-2 border-black w-32 mx-auto"></div>
          </div>
          <div className="w-32 flex justify-end">
            {projectInfo.contractorLogoUrl && <img src={projectInfo.contractorLogoUrl} alt="Contractor Logo" className="max-h-16 w-auto object-contain" referrerPolicy="no-referrer" />}
          </div>
        </div>

        {/* Main Title */}
        <div className="text-center mt-12 mb-16">
          <h1 className="text-[32px] font-bold uppercase leading-tight mb-2">{title}</h1>
          <h2 className="text-[24px] font-bold uppercase leading-tight">{subtitle}</h2>
          {projectInfo.contractNumber && (
            <p className="mt-4 italic text-[14px]">(Hợp đồng số: {projectInfo.contractNumber})</p>
          )}
        </div>

        {/* Project Details */}
        <div className="space-y-6 text-[16px] mb-12 px-8">
          <div className="flex items-start">
            <div className="w-40 font-bold uppercase shrink-0">DỰ ÁN:</div>
            <div className="font-bold uppercase">{projectInfo.projectName}</div>
          </div>
          <div className="flex items-start">
            <div className="w-40 font-bold uppercase shrink-0">HẠNG MỤC:</div>
            <div className="font-bold uppercase">{projectInfo.categoryName}</div>
          </div>
          <div className="flex items-start">
            <div className="w-40 font-bold uppercase shrink-0">ĐỊA ĐIỂM:</div>
            <div className="font-bold uppercase">{projectInfo.location}</div>
          </div>
          <div className="flex items-start">
            <div className="w-40 font-bold uppercase shrink-0">CHỦ ĐẦU TƯ:</div>
            <div className="font-bold uppercase">{projectInfo.investor}</div>
          </div>
          <div className="flex items-start">
            <div className="w-40 font-bold uppercase shrink-0">NHÀ THẦU:</div>
            <div className="font-bold uppercase">{projectInfo.contractor}</div>
          </div>
        </div>

        {/* Project Image */}
        <div className="flex-1 flex items-center justify-center overflow-hidden rounded-xl border border-gray-200 shadow-sm bg-gray-50 mb-12">
          {projectThumbnail ? (
            <img 
              src={projectThumbnail} 
              alt="Project Thumbnail" 
              className="w-full h-full object-cover" 
              referrerPolicy="no-referrer"
            />
          ) : (
            <div className="text-gray-300 italic">Chưa có ảnh dự án</div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-auto">
          <div className="font-bold text-[18px] uppercase">
            {projectInfo.province || "TÂY NINH"} - {currentYear}
          </div>
        </div>
      </div>
    </div>
  );
};
