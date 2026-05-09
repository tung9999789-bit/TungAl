/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { Question } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateEnhancedQuiz(rawText: string): Promise<Partial<Question>[]> {
  const prompt = `
    Dưới đây là nội dung thô từ một tài liệu Word chứa các câu hỏi và đáp án (có thể là câu hỏi trắc nghiệm hoặc tự luận ngắn). 
    Hãy trích xuất các câu hỏi và đáp án đúng. 
    Với mỗi câu hỏi, hãy tạo thêm 3 đáp án sai (distractors) hợp lý để tạo thành câu hỏi trắc nghiệm có 4 lựa chọn.
    Đồng thời đưa ra lời giải thích tại sao đáp án gốc là đúng.
    Trả về kết quả dưới dạng JSON.

    Nội dung:
    ${rawText}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING, description: "Nội dung câu hỏi" },
              correctAnswer: { type: Type.STRING, description: "Đáp án đúng duy nhất" },
              distractors: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "3 đáp án sai" 
              },
              explanation: { type: Type.STRING, description: "Giải thích ngắn gọn tại sao đáp án đó đúng" }
            },
            required: ["question", "correctAnswer", "distractors", "explanation"]
          }
        }
      }
    });

    const result = JSON.parse(response.text || "[]");
    return result;
  } catch (error) {
    console.error("AI Generation Error:", error);
    throw error;
  }
}

export async function* chatWithAI(
  message: string, 
  history: { role: string; parts: string; images?: { b64: string; mimeType: string }[] }[], 
  systemContext?: string,
  currentImages?: { b64: string; mimeType: string }[]
) {
  try {
    const formattedHistory = history.map(h => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [
        { text: h.parts },
        ...(h.images ? h.images.map(img => ({ inlineData: { data: img.b64, mimeType: img.mimeType } })) : [])
      ]
    }));

    const userParts: any[] = [{ text: message }];
    if (currentImages && currentImages.length > 0) {
      currentImages.forEach(img => {
        userParts.push({ inlineData: { data: img.b64, mimeType: img.mimeType } });
      });
    }

    const response = await ai.models.generateContentStream({
      model: "gemini-3-flash-preview",
      contents: [
        ...(systemContext ? [
          { role: "user", parts: [{ text: `Thông tin ngữ cảnh hệ thống: ${systemContext}` }] }, 
          { role: "model", parts: [{ text: "Đã hiểu. Tôi sẽ sử dụng ngữ cảnh này để hỗ trợ người dùng." }] }
        ] : []),
        ...formattedHistory,
        { role: "user", parts: userParts }
      ],
      config: {
        systemInstruction: "Bạn là Thanh Tùng AI - một giáo viên trợ giảng đa năng và thông minh, có khả năng giải đáp mọi môn học từ Toán, Lý, Hóa đến Văn, Anh, Sử, Địa. Phong cách của bạn chuyên nghiệp, ân cần và sư phạm. Hãy giải thích cặn kẽ dựa trên hình ảnh hoặc văn bản người dùng cung cấp. Nếu người dùng gửi hình ảnh bài tập, hãy giải chi tiết từng bước và đưa ra các lưu ý quan trọng. Hãy luôn xưng hô thân thiện (Thầy/Cô - Em) và khuyến khích học sinh tư duy. QUAN TRỌNG: Hãy sử dụng định dạng LaTeX cho tất cả các ký hiệu, công thức và phương trình toán học (ví dụ: use $x^2$ for inline or $$E=mc^2$$ for block math) để đảm bảo hiển thị đẹp mắt và chuyên nghiệp.",
      },
    });

    for await (const chunk of response) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (error) {
    console.error("Chat Error:", error);
    throw error;
  }
}
