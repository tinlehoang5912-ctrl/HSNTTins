import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        
        // Compress and return as base64
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        
        // If still too large (approx 800KB limit for safety), reduce quality further
        if (compressedBase64.length > 800000 && quality > 0.1) {
          resolve(compressImage(file, maxWidth, maxHeight, quality - 0.2));
        } else {
          resolve(compressedBase64);
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

export function safeJsonParse(text: string): any {
  if (!text) return null;
  
  // Remove markdown code blocks if present
  let cleaned = text.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
  
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.warn("Initial JSON parse failed, attempting repair...", e);
    
    let fixedText = cleaned;
    
    // 1. Handle potential truncation by balancing braces and brackets
    let inString = false;
    let escaped = false;
    const stack: string[] = [];
    
    for (let i = 0; i < fixedText.length; i++) {
      const char = fixedText[i];
      if (char === '"' && !escaped) {
        inString = !inString;
      } else if (char === '\\' && !escaped) {
        escaped = true;
        continue;
      } else if (!inString) {
        if (char === '{') stack.push('}');
        else if (char === '[') stack.push(']');
        else if (char === '}' || char === ']') {
          if (stack.length > 0 && stack[stack.length - 1] === char) {
            stack.pop();
          }
        }
      }
      escaped = false;
    }

    // If we're still in a string, close it
    if (inString) {
      fixedText += '"';
    }

    // If there's a trailing comma before closing, remove it
    fixedText = fixedText.trim();
    if (fixedText.endsWith(',')) {
      fixedText = fixedText.slice(0, -1);
    }

    // Close all open structures
    while (stack.length > 0) {
      const closer = stack.pop();
      // Check if we need a comma before closing if we just closed a string or object
      fixedText = fixedText.trim();
      if (fixedText.endsWith(',')) {
        fixedText = fixedText.slice(0, -1);
      }
      fixedText += closer;
    }

    try {
      return JSON.parse(fixedText);
    } catch (repairError) {
      console.error("JSON repair failed. Original text length:", text.length);
      console.error("Fixed text snippet:", fixedText.slice(-100));
      throw repairError;
    }
  }
}

export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
