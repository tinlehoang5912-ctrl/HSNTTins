import { GoogleGenAI, Type } from "@google/genai";
import { safeJsonParse } from "../lib/utils";

export const generateChecklist = async (itemName: string, style: "simple" | "professional" = "professional") => {
  // Use a more robust way to access the API key
  const apiKey = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : (import.meta as any).env?.VITE_GEMINI_API_KEY;
  
  if (!apiKey) {
    throw new Error("Cấu hình hệ thống thiếu GEMINI_API_KEY. Vui lòng kiểm tra cài đặt.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    console.log(`Generating checklist for: ${itemName} with style: ${style}`);
    const stylePrompt = style === "simple" 
      ? "Hãy tạo checklist theo phong cách ĐƠN GIẢN, NGẮN GỌN. Nội dung ghi ít bị soi, tập trung vào các công tác chính để đủ điều kiện nghiệm thu lấy tiền, không rườm rà."
      : "Hãy tạo checklist theo phong cách CHUYÊN NGHIỆP, BÀI BẢN. Nội dung chi tiết, đầy đủ các bước kiểm tra kỹ thuật theo tiêu chuẩn quy định.";

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Dựa trên tên hạng mục nghiệm thu: "${itemName}", hãy tạo một danh sách các nội dung kiểm tra chất lượng thi công và xác định tiêu chuẩn nghiệm thu chính. 
      ${stylePrompt}
      Trả về kết quả dưới dạng JSON object gồm 2 trường:
      - standard: Tiêu chuẩn nghiệm thu chính (ví dụ: TCVN 4085:2011, TCVN 9361:2012, ...)
      - checklist: mảng các đối tượng có 3 trường: 
        - task: Công tác kiểm tra (ví dụ: Kiểm tra cao độ, Kiểm tra kích thước hình học, ...)
        - basis: Cơ sở kiểm tra (ví dụ: Hồ sơ thiết kế, TCVN 4085:2011, ...)
        - method: Phương pháp kiểm tra (ví dụ: Bằng mắt, Thước thép, Máy thủy bình, ...).
      Hãy tạo khoảng 5-10 mục quan trọng nhất cho checklist.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            standard: { type: Type.STRING },
            checklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  task: { type: Type.STRING },
                  basis: { type: Type.STRING },
                  method: { type: Type.STRING }
                },
                required: ["task", "basis", "method"]
              }
            }
          },
          required: ["standard", "checklist"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("AI không trả về nội dung. Vui lòng thử lại.");
    }

    console.log("AI Response received:", text);
    const parsed = safeJsonParse(text);
    
    if (!parsed || !Array.isArray(parsed.checklist)) {
      throw new Error("Định dạng dữ liệu AI không hợp lệ.");
    }

    return parsed as { standard: string; checklist: { task: string; basis: string; method: string }[] };
  } catch (e) {
    console.error("Failed to generate or parse checklist:", e);
    throw e;
  }
};

export const generateProjectItems = async (projectDescription: string) => {
  const apiKey = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : (import.meta as any).env?.VITE_GEMINI_API_KEY;
  
  if (!apiKey) {
    throw new Error("Cấu hình hệ thống thiếu GEMINI_API_KEY. Vui lòng kiểm tra cài đặt.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    console.log(`Generating project items for: ${projectDescription}`);
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Dựa trên mô tả dự án Cơ điện (MEP): "${projectDescription}", hãy tạo một danh sách đầy đủ các hạng mục công việc cần nghiệm thu.
      Trả về kết quả dưới dạng JSON object chứa mảng "items", mỗi đối tượng trong mảng có 2 trường:
      - code: Mã hạng mục viết tắt bằng tiếng Anh (ví dụ: DR, DR1, EL, EL1, WS, WS1...). 
        QUY TẮC ĐẶT MÃ:
        1. Không dùng tiền tố "MEP".
        2. Sử dụng các chữ cái viết tắt tiếng Anh của hạng mục (ví dụ: DR cho Drainage, WS cho Water Supply, EL cho Electrical, FF cho Fire Fighting).
        3. Tuyệt đối không sử dụng ký tự tiếng Việt có dấu trong mã.
        4. Tuyệt đối không sử dụng dấu gạch ngang "-".
        5. Nếu cần phân cách, hãy dùng dấu chấm ".".
      - name: Tên hạng mục bằng tiếng Việt (ví dụ: Lắp đặt đường ống thoát nước mưa, Lắp đặt phễu thu nước sân vườn, ...)
      Hãy tạo danh sách chi tiết và đầy đủ nhất có thể cho loại dự án này.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  name: { type: Type.STRING }
                },
                required: ["code", "name"]
              }
            }
          },
          required: ["items"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("AI không trả về nội dung.");

    const parsed = safeJsonParse(text);
    
    if (!parsed || !Array.isArray(parsed.items)) {
      throw new Error("Định dạng dữ liệu AI không hợp lệ.");
    }

    return parsed.items as { code: string; name: string }[];
  } catch (e) {
    console.error("Failed to generate project items:", e);
    throw e;
  }
};
