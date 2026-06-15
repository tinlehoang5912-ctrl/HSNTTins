import { GoogleGenAI, Type } from "@google/genai";
import { QuantityItem } from "../types";
import { safeJsonParse, delay } from "../lib/utils";

const apiKey = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : (import.meta as any).env?.VITE_GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: apiKey! });

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 8, baseDelay = 5000): Promise<T> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      const errorString = JSON.stringify(error);
      const errorMessage = error?.message || "";
      const errorStatus = error?.status || (error as any)?.response?.status;
      const errorCode = (error as any)?.error?.code || (error as any)?.code;
      
      const isRateLimit = 
        errorStatus === 429 || 
        errorCode === 429 ||
        errorMessage.includes("429") || 
        errorMessage.includes("quota") ||
        errorMessage.includes("limit") ||
        errorMessage.includes("RESOURCE_EXHAUSTED") ||
        errorString.includes("429") ||
        errorString.includes("quota") ||
        errorString.includes("limit") ||
        errorString.includes("RESOURCE_EXHAUSTED");

      if (isRateLimit && i < maxRetries - 1) {
        const waitTime = baseDelay * Math.pow(2, i);
        console.warn(`Rate limit hit. Retrying in ${waitTime}ms... (Attempt ${i + 1}/${maxRetries})`);
        await delay(waitTime);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

export async function extractMaterialDataFromImage(image: { base64: string, mimeType: string }) {
  return withRetry(async () => {
    const model = "gemini-3-flash-preview";
    
    const prompt = `Bạn là một chuyên gia bóc tách khối lượng vật tư từ biên bản bàn giao hoặc phiếu giao hàng.
    Hãy trích xuất danh sách vật tư từ hình ảnh này.
    Trả về kết quả dưới dạng một đối tượng JSON:
    {
      "itemCode": "Mã hạng mục (nếu có)",
      "zoneCode": "Mã phân khu (nếu có)",
      "areaName": "Vị trí/Khu vực (nếu có)",
      "inspectionDate": "Ngày nghiệm thu (YYYY-MM-DD, nếu có)",
      "quantityDetails": [
        {
          "name": "Tên vật tư + Quy cách/Kích thước (Gộp chung vào đây)",
          "specification": "Nhãn hiệu/Thương hiệu (Nếu không có hoặc không rõ hãy để trống)",
          "unit": "Đơn vị tính",
          "quantity": 100,
          "notes": "Ghi chú (nếu có)"
        }
      ]
    }
    Nếu hình ảnh không chứa thông tin, hãy trả về một đối tượng rỗng hoặc có các mảng rỗng.
    Đảm bảo số lượng là kiểu số.
    Chỉ trích xuất các vật tư thực sự có trong ảnh, không lặp lại dữ liệu. Nếu danh sách quá dài, hãy trích xuất tối đa 50 mục quan trọng nhất để đảm bảo tính ổn định.`;

    const imagePart = {
      inlineData: {
        data: image.base64,
        mimeType: image.mimeType,
      },
    };

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          parts: [
            { text: prompt },
            imagePart,
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 8192,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            itemCode: { type: Type.STRING },
            zoneCode: { type: Type.STRING },
            areaName: { type: Type.STRING },
            inspectionDate: { type: Type.STRING },
            quantityDetails: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  specification: { type: Type.STRING },
                  unit: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ["name", "unit", "quantity"],
              },
            },
          },
        },
      },
    });

    let text = response.text;
    if (!text) return null;

    return safeJsonParse(text);
  });
}

export async function extractMaterialDataFromImages(images: { base64: string, mimeType: string }[]) {
  const results = [];
  for (let i = 0; i < images.length; i++) {
    const result = await extractMaterialDataFromImage(images[i]);
    results.push(result);
    // Add a delay between requests to avoid hitting rate limits for batch uploads
    if (i < images.length - 1) {
      await delay(2000); 
    }
  }
  return results;
}
