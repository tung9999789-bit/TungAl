import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageCircle, X, Send, Loader2, Bot, Minimize2, Image as ImageIcon } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { chatWithAI } from '../services/gemini';

interface Message {
  role: 'user' | 'assistant';
  parts: string;
  images?: { b64: string; mimeType: string }[];
}

interface ChatBotProps {
  currentContext?: string;
}

export const ChatBot: React.FC<ChatBotProps> = ({ currentContext }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', parts: 'Chào em! Thầy là Thanh Tùng AI. Thầy có thể giúp gì cho em trong học tập hôm nay? Em có thể hỏi về bất cứ môn học nào, hoặc gửi hình ảnh bài toán khó lên đây nhé!' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<{ b64: string; mimeType: string; preview: string }[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []) as File[];
    if (selectedImages.length + files.length > 5) {
      alert("Em chỉ có thể tải lên tối đa 5 hình ảnh mỗi lần.");
      return;
    }

    files.forEach(file => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const b64 = (event.target?.result as string).split(',')[1];
        setSelectedImages(prev => [...prev, { 
          b64, 
          mimeType: file.type, 
          preview: event.target?.result as string 
        }]);
      };
      reader.readAsDataURL(file);
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSend = async () => {
    if ((!input.trim() && selectedImages.length === 0) || isLoading) return;

    const userMessage = input.trim();
    const currentImgs = [...selectedImages];
    
    setInput('');
    setSelectedImages([]);
    
    setMessages(prev => [...prev, { 
      role: 'user', 
      parts: userMessage, 
      images: currentImgs.map(img => ({ b64: img.b64, mimeType: img.mimeType })) 
    }]);
    setIsLoading(true);

    try {
      const history = messages.map(m => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: m.parts,
        images: m.images
      }));

      setMessages(prev => [...prev, { role: 'assistant', parts: '' }]);

      let fullResponse = '';
      const stream = chatWithAI(
        userMessage, 
        history, 
        currentContext, 
        currentImgs.map(img => ({ b64: img.b64, mimeType: img.mimeType }))
      );
      
      for await (const chunk of stream) {
        fullResponse += chunk;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].parts = fullResponse;
          return newMessages;
        });
      }
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', parts: 'Xin lỗi em, phía thầy vừa có chút trục trặc kỹ thuật. Em thử hỏi lại nhé!' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100]">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-4 w-[350px] sm:w-[450px] h-[600px] bg-white rounded-[32px] shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-4 bg-indigo-600 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-sm">Thầy Thanh Tùng AI</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="text-[10px] text-indigo-100 font-medium">Đang sẵn sàng giúp em</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <Minimize2 size={20} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[90%] space-y-2 ${msg.role === 'user' ? 'flex flex-col items-end' : 'flex flex-col items-start'}`}>
                    {msg.images && msg.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-1 justify-end">
                        {msg.images.map((img, imgIdx) => (
                          <img 
                            key={imgIdx} 
                            src={`data:${img.mimeType};base64,${img.b64}`} 
                            alt="upload" 
                            className="w-20 h-20 object-cover rounded-xl border border-slate-200" 
                          />
                        ))}
                      </div>
                    )}
                    <div className={`p-4 rounded-3xl text-sm leading-relaxed shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none' 
                        : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'
                    }`}>
                      {msg.parts ? (
                        <div className="markdown-body">
                          <ReactMarkdown 
                            remarkPlugins={[remarkMath]} 
                            rehypePlugins={[rehypeKatex]}
                          >
                            {msg.parts}
                          </ReactMarkdown>
                        </div>
                      ) : (isLoading && i === messages.length - 1 ? <Loader2 className="animate-spin" size={16} /> : null)}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Image Previews */}
            {selectedImages.length > 0 && (
              <div className="px-4 py-2 border-t border-slate-100 flex gap-2 overflow-x-auto bg-slate-50/50">
                {selectedImages.map((img, idx) => (
                  <div key={idx} className="relative shrink-0">
                    <img src={img.preview} alt="preview" className="w-14 h-14 object-cover rounded-lg border border-slate-200" />
                    <button 
                      onClick={() => removeImage(idx)}
                      className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 shadow-md"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-slate-100 bg-white">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-50 rounded-xl transition-all"
                  title="Chọn tối đa 5 ảnh"
                >
                  <ImageIcon size={24} />
                </button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageSelect} 
                  multiple 
                  accept="image/*" 
                  className="hidden" 
                />
                <div className="flex-1 relative">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                    placeholder={selectedImages.length > 0 ? "Em muốn hỏi gì về những ảnh này?" : "Hỏi thầy gì đó đi em..."}
                    className="w-full pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none text-sm transition-all"
                  />
                  <button
                    onClick={handleSend}
                    disabled={(!input.trim() && selectedImages.length === 0) || isLoading}
                    className="absolute right-2 top-1.5 p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-xl disabled:opacity-50 transition-colors"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(!isOpen)}
        className="w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-xl shadow-indigo-100 flex items-center justify-center group relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        {isOpen ? <X className="relative z-10" /> : <MessageCircle className="relative z-10" />}
        {!isOpen && (
          <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full border-2 border-white animate-bounce flex items-center justify-center">
            <div className="w-1.5 h-1.5 bg-white rounded-full" />
          </div>
        )}
      </motion.button>
    </div>
  );
};
