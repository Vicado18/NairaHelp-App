import React, { useState } from 'react';
import { X, Sparkles, Send, ArrowRight, CheckCircle2, MapPin, Clock, Calendar, AlertCircle } from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { Category } from '../types/index.ts';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSubmitParsedRequest: (parsed: any) => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({
  isOpen,
  onClose,
  categories,
  onSubmitParsedRequest,
}) => {
  if (!isOpen) return null;

  const [prompt, setPrompt] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [parsedResult, setParsedResult] = useState<any | null>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/parse-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const data = await res.json();
      setParsedResult(data);
    } catch (err) {
      console.error('Error analyzing request:', err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleUseRequest = () => {
    if (!parsedResult) return;
    onSubmitParsedRequest(parsedResult);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div 
        className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-linear-to-r from-emerald-800 to-teal-900 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-700/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 mb-1">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h3 className="font-bold text-lg">AI Service Diagnostic</h3>
          </div>
          <p className="text-xs text-emerald-100">
            Tell us what is broken or what you need in plain words. Our AI will analyze your issue, suggest pricing, and match local verified artisans in Port Harcourt.
          </p>
        </div>

        {/* Body */}
        <div className="p-6">
          {!parsedResult ? (
            <form onSubmit={handleAnalyze} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Describe Your Problem
                </label>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  rows={4}
                  placeholder="e.g. My standing AC in Peter Odili road stopped chilling and is making a rattling noise. I need someone to check the gas and compressor today..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                  required
                />
              </div>

              {/* Suggestions */}
              <div>
                <p className="text-[11px] font-semibold text-slate-400 mb-1.5">Try an example prompt:</p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrompt("My distribution socket is sparking when I plug the iron. Need an electrician in D-Line today.")}
                    className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-900 px-2.5 py-1 rounded-full cursor-pointer transition-colors"
                  >
                    ⚡ Sparking socket in D-Line
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrompt("Kitchen sink pipe is leaking water all over the floor. Need a plumber in Old GRA urgently.")}
                    className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-900 px-2.5 py-1 rounded-full cursor-pointer transition-colors"
                  >
                    🚰 Leaking sink pipe in Old GRA
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrompt("3-bedroom flat deep cleaning before moving in next weekend at Peter Odili road.")}
                    className="text-[11px] bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-900 px-2.5 py-1 rounded-full cursor-pointer transition-colors"
                  >
                    🧹 3-Bedroom flat deep cleaning
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={analyzing}
                className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
              >
                {analyzing ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Analyzing Problem & Estimating Cost...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Diagnose & Match Providers</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4 animate-in fade-in">
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm mb-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>We Understood Your Request!</span>
                </div>
                <p className="text-xs text-emerald-700">
                  Review the extracted details below. You can proceed directly to match providers or adjust before submitting.
                </p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Service Category:</span>
                  <span className="font-bold text-slate-900 capitalize">{parsedResult.categorySlug.replace('-', ' ')}</span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Service Title:</span>
                  <span className="font-bold text-slate-900">{parsedResult.serviceTitle}</span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Target Location:</span>
                  <span className="font-bold text-slate-900 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {parsedResult.location}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Urgency Level:</span>
                  <span className={`font-bold px-2 py-0.5 rounded-full uppercase text-[10px] ${
                    parsedResult.urgency === 'urgent'
                      ? 'bg-rose-100 text-rose-800'
                      : parsedResult.urgency === 'today'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    {parsedResult.urgency}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg">
                  <span className="text-slate-500">Estimated Market Cost:</span>
                  <span className="font-bold text-emerald-800">
                    {formatNaira(parsedResult.suggestedBudgetMin)} – {formatNaira(parsedResult.suggestedBudgetMax)}
                  </span>
                </div>

                {parsedResult.clarifyingQuestions && parsedResult.clarifyingQuestions.length > 0 && (
                  <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg text-amber-900">
                    <p className="font-bold text-[11px] flex items-center gap-1 mb-1">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                      Helpful Diagnostic Note:
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-800">
                      {parsedResult.clarifyingQuestions[0]}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setParsedResult(null)}
                  className="flex-1 py-2.5 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Edit Description
                </button>
                <button
                  type="button"
                  onClick={handleUseRequest}
                  className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <span>Find Matching Pros</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
