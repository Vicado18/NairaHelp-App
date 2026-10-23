import React, { useState } from 'react';
import { Code2, Key, Copy, Check, Terminal, ExternalLink, Globe, Shield } from 'lucide-react';

export const ApiDocsView: React.FC = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const endpoints = [
    {
      method: 'GET',
      path: '/api/providers',
      description: 'Search and filter verified local service providers in Port Harcourt.',
      headers: 'None (Public)',
      query: '?category=electrical&verifiedOnly=true&query=generator',
      response: `[
  {
    "id": 1,
    "businessName": "Emeka Electrical Services",
    "verificationStatus": "verified",
    "rating": "4.8",
    "completedJobs": 127,
    "responseTime": "10 mins",
    "serviceRadius": 20,
    "services": [
      {
        "id": 1,
        "name": "Socket & Switch Replacement",
        "priceFrom": 7500,
        "priceTo": 15000,
        "duration": "1 - 2 hours"
      }
    ]
  }
]`,
    },
    {
      method: 'POST',
      path: '/api/service-requests',
      description: 'Post a new customer service request with location, budget, and urgency.',
      headers: 'Authorization: Bearer <Firebase_ID_Token>',
      body: `{
  "categoryId": 1,
  "title": "Sparking Distribution Box Fix",
  "description": "Breaker tripping repeatedly in Old GRA",
  "location": "Peter Odili Road, Port Harcourt",
  "preferredDate": "2026-10-06",
  "preferredTime": "10:00 AM",
  "urgency": "today",
  "budget": 25000
}`,
      response: `{
  "id": 14,
  "status": "open",
  "customerId": 2,
  "createdAt": "2026-10-03T10:00:00Z"
}`,
    },
    {
      method: 'POST',
      path: '/api/bookings',
      description: 'Create an escrow-backed service booking and calculate the 5% platform fee.',
      headers: 'Authorization: Bearer <Firebase_ID_Token>',
      body: `{
  "providerId": 1,
  "serviceId": 1,
  "scheduledAt": "2026-10-05 at 10:00 AM",
  "location": "Peter Odili Road, Port Harcourt",
  "subtotal": 25000,
  "notes": "Bring testing multimeter"
}`,
      response: `{
  "id": 42,
  "status": "pending",
  "subtotal": 25000,
  "platformFee": 1250,
  "total": 26250,
  "providerAmount": 25000
}`,
    },
    {
      method: 'POST',
      path: '/api/payments/initialize',
      description: 'Initialize a Paystack checkout session for an escrow booking.',
      headers: 'Authorization: Bearer <Firebase_ID_Token>',
      body: `{
  "bookingId": 42
}`,
      response: `{
  "reference": "nh_pay_17300000_89211",
  "authorizationUrl": "https://checkout.paystack.com/access_code",
  "accessCode": "acc_sample_code"
}`,
    },
    {
      method: 'POST',
      path: '/api/payments/verify',
      description: 'Verify payment with Paystack server-side and lock funds in escrow.',
      headers: 'Authorization: Bearer <Firebase_ID_Token>',
      body: `{
  "reference": "nh_pay_17300000_89211",
  "bookingId": 42
}`,
      response: `{
  "success": true,
  "payment": {
    "id": 9,
    "status": "successful",
    "amount": 26250,
    "paymentMethod": "paystack_card"
  }
}`,
    },
    {
      method: 'POST',
      path: '/api/ai/parse-request',
      description: 'Interpret unstructured natural language customer requests into structured data.',
      headers: 'None (Public)',
      body: `{
  "prompt": "My standing AC in Peter Odili road is blowing warm air and needs gas refill today"
}`,
      response: `{
  "categorySlug": "ac-repair",
  "serviceTitle": "AC Gas Refill & Cooling Diagnostics",
  "urgency": "today",
  "location": "Peter Odili road, Port Harcourt",
  "suggestedBudgetMin": 15000,
  "suggestedBudgetMax": 35000,
  "clarifyingQuestions": ["Is the outdoor compressor turning on?"]
}`,
    },
  ];

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Hero Header */}
      <div className="bg-slate-900 rounded-3xl p-6 sm:p-10 text-white shadow-xl mb-8 border border-slate-800">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
            <Code2 className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            Developer Documentation & OpenAPI Specs
          </span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black tracking-tight">NAIRAHELP REST API v1.0</h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-2 max-w-3xl leading-relaxed">
          Integrate NAIRAHELP local services into your third-party logistics, property management, or consumer fintech platform. Supports OAuth Bearer tokens, Escrow payment hooks, and Nigerian location services.
        </p>

        <div className="flex flex-wrap items-center gap-4 mt-6 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Base URL: <strong>https://nairahelp.ng/api</strong></span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
            <Shield className="w-3.5 h-3.5 text-emerald-400" />
            <span>Auth: <strong>Bearer JWT (Firebase / OAuth)</strong></span>
          </div>
        </div>
      </div>

      {/* Endpoints Catalog */}
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-slate-900">API Endpoints Catalog</h2>

        {endpoints.map((ep, idx) => (
          <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {/* Title Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase font-mono ${
                  ep.method === 'GET' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {ep.method}
                </span>
                <span className="font-mono text-xs sm:text-sm font-bold text-slate-900">{ep.path}</span>
              </div>
              <span className="text-xs text-slate-500">{ep.description}</span>
            </div>

            {/* Details */}
            <div className="p-5 space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-bold text-slate-700">Security: </span>
                  <code>{ep.headers}</code>
                </div>
                {ep.query && (
                  <div>
                    <span className="font-bold text-slate-700">Sample Query: </span>
                    <code className="text-emerald-700">{ep.query}</code>
                  </div>
                )}
              </div>

              {ep.body && (
                <div>
                  <span className="font-bold uppercase text-[10px] text-slate-400 block mb-1">Request Body (JSON)</span>
                  <pre className="bg-slate-900 text-emerald-300 p-3 rounded-xl overflow-x-auto font-mono text-[11px] leading-relaxed">
                    {ep.body}
                  </pre>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold uppercase text-[10px] text-slate-400">Response 200 OK</span>
                  <button
                    onClick={() => handleCopy(ep.response, idx)}
                    className="text-[10px] text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedIndex === idx ? 'Copied' : 'Copy Response'}</span>
                  </button>
                </div>
                <pre className="bg-slate-950 text-slate-200 p-3 rounded-xl overflow-x-auto font-mono text-[11px] leading-relaxed">
                  {ep.response}
                </pre>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
