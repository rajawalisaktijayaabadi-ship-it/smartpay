import React, { useState } from 'react';
import { Modal } from '../../components/ui/modal';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { aiService } from '../../services/ai/ai.service';
import { Bot, Sparkles, Send, ArrowRight, CheckCircle2 } from 'lucide-react';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string) => void;
}

export function AiAssistantModal({ isOpen, onClose, onNavigate }: AiAssistantModalProps) {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string; actions?: Array<{ label: string; route: string }> }>>([
    {
      sender: 'ai',
      text: 'Halo! Saya asisten AI pintar SmartPay. Saya dapat membantu Anda seputar cara top up saldo, info produk PPOB & Travel, integrasi API Payment Gateway, atau aturan komisi reseller. Ada yang bisa saya bantu?',
      actions: [
        { label: 'Cara Top Up Saldo', route: '/customer/wallet' },
        { label: 'Katalog Token PLN', route: '/customer/ppob' },
        { label: 'Info Merchant Payment Gateway', route: '/merchant' },
      ],
    },
  ]);

  const handleSend = async (queryText?: string) => {
    const textToSend = queryText || prompt;
    if (!textToSend.trim()) return;

    setMessages((prev) => [...prev, { sender: 'user', text: textToSend }]);
    setPrompt('');
    setIsLoading(true);

    try {
      const response = await aiService.consult({ prompt: textToSend });
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: response.answer,
          actions: response.suggestedActions,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'Maaf, terjadi kendala saat memproses pertanyaan Anda. Silakan coba kembali.',
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Smart AI Financial & PPOB Assistant"
      description="Didukung Gemini AI dengan integrasi domain fintech dan operasional platform"
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Chat Message History */}
        <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-slate-900 text-white dark:bg-emerald-600 rounded-tr-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-xs border border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.sender === 'ai' && (
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-500 dark:text-indigo-400 mb-1">
                    <Sparkles className="w-3 h-3" /> SmartPay AI
                  </div>
                )}
                <p>{m.text}</p>
              </div>

              {/* Action Buttons if recommended by AI */}
              {m.actions && m.actions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {m.actions.map((act, aIdx) => (
                    <button
                      key={aIdx}
                      onClick={() => {
                        onNavigate(act.route);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition-colors"
                    >
                      {act.label} <ArrowRight className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-2 p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit text-xs text-slate-500 animate-pulse">
              <Sparkles className="w-4 h-4 text-indigo-500 animate-spin" /> Sedang menganalisis jawaban cerdas...
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Input
            placeholder="Tanyakan apa saja (contoh: cara top up saldo, beli token PLN)..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
          />
          <Button
            size="md"
            disabled={!prompt.trim() || isLoading}
            onClick={() => handleSend()}
            leftIcon={<Send className="w-4 h-4" />}
          >
            Kirim
          </Button>
        </div>
      </div>
    </Modal>
  );
}
