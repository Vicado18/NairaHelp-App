import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
if (apiKey) {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface ParsedServiceRequest {
  categorySlug: string;
  serviceTitle: string;
  urgency: 'normal' | 'today' | 'urgent';
  location: string;
  estimatedComplexity: string;
  suggestedBudgetMin: number;
  suggestedBudgetMax: number;
  clarifyingQuestions: string[];
}

export interface AiFinancialAdvisorResponse {
  classification: 'Educational Information' | 'Financial Calculation' | 'Budget Recommendation';
  headline: string;
  explanation: string;
  actionSteps: string[];
  calculatedFigures?: {
    label: string;
    valueNaira: string;
  }[];
  regulatoryDisclaimer: string;
}

export async function parseNaturalLanguageRequest(userPrompt: string): Promise<ParsedServiceRequest> {
  const fallback: ParsedServiceRequest = {
    categorySlug: 'electrical',
    serviceTitle: 'Electrical Inspection and Diagnostic',
    urgency: 'normal',
    location: 'Port Harcourt',
    estimatedComplexity: 'Standard Inspection',
    suggestedBudgetMin: 7000,
    suggestedBudgetMax: 15000,
    clarifyingQuestions: ['Is the issue affecting a single appliance or your entire distribution box?'],
  };

  if (!aiClient) {
    const lower = userPrompt.toLowerCase();
    if (lower.includes('ac') || lower.includes('cool') || lower.includes('chilling') || lower.includes('fridge')) {
      fallback.categorySlug = 'ac-repair';
      fallback.serviceTitle = 'AC Cooling & Refrigerant Diagnostics';
      fallback.suggestedBudgetMin = 15000;
      fallback.suggestedBudgetMax = 35000;
    } else if (lower.includes('clean') || lower.includes('wash') || lower.includes('dust') || lower.includes('fumigate')) {
      fallback.categorySlug = 'cleaning';
      fallback.serviceTitle = 'Home / Apartment Deep Cleaning';
      fallback.suggestedBudgetMin = 25000;
      fallback.suggestedBudgetMax = 50000;
    } else if (lower.includes('screen') || lower.includes('phone') || lower.includes('laptop') || lower.includes('battery')) {
      fallback.categorySlug = 'phone-repair';
      fallback.serviceTitle = 'Device Screen / Hardware Replacement';
      fallback.suggestedBudgetMin = 18000;
      fallback.suggestedBudgetMax = 45000;
    } else if (lower.includes('car') || lower.includes('engine') || lower.includes('brake') || lower.includes('oil')) {
      fallback.categorySlug = 'auto-mechanic';
      fallback.serviceTitle = 'Automobile Diagnostics & Mechanical Inspection';
      fallback.suggestedBudgetMin = 12000;
      fallback.suggestedBudgetMax = 30000;
    } else if (lower.includes('plumb') || lower.includes('leak') || lower.includes('pipe') || lower.includes('tank')) {
      fallback.categorySlug = 'plumbing';
      fallback.serviceTitle = 'Plumbing Leak Detection & Pipe Repair';
      fallback.suggestedBudgetMin = 10000;
      fallback.suggestedBudgetMax = 25000;
    }
    if (lower.includes('today') || lower.includes('now') || lower.includes('quick')) {
      fallback.urgency = 'today';
    }
    return fallback;
  }

  try {
    const prompt = `You are NAIRAHELP's local services assistant for Port Harcourt, Nigeria.
Analyze this customer's service request:
"${userPrompt}"

Output ONLY a raw valid JSON object with these keys:
{
  "categorySlug": "one of: electrical, plumbing, ac-repair, generator-repair, cleaning, auto-mechanic, painting, phone-repair, tailoring, beauty, moving, tutoring",
  "serviceTitle": "A concise title of the required service",
  "urgency": "normal" | "today" | "urgent",
  "location": "location mentioned or 'Port Harcourt'",
  "estimatedComplexity": "Low / Medium / High",
  "suggestedBudgetMin": integer in NGN (Naira),
  "suggestedBudgetMax": integer in NGN (Naira),
  "clarifyingQuestions": ["one or two helpful questions"]
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as ParsedServiceRequest;
    }
    return fallback;
  } catch (err) {
    console.warn('Gemini request interpretation fallback triggered:', err);
    return fallback;
  }
}

export async function generateProviderMarketing(
  businessName: string,
  serviceName: string,
  discount: string = '10%'
): Promise<{ whatsappBroadcast: string; socialMediaCaption: string; advice: string }> {
  if (!aiClient) {
    return {
      whatsappBroadcast: `👋 Hello valued customers! *${businessName}* is offering a special *${discount} discount* on *${serviceName}* in Port Harcourt this week! Book verified service directly on NAIRAHELP today. Tap here to book: https://nairahelp.ng`,
      socialMediaCaption: `Need quality ${serviceName} in Port Harcourt? Don't stress! ${businessName} gets the job done right the first time. Verified on NAIRAHELP. ⚡ #PortHarcourt #PHServices #${serviceName.replace(/\s+/g, '')} #NairaHelp`,
      advice: `Encourage satisfied customers to leave 5-star reviews immediately after completion. Verified reviews boost your ranking on NAIRAHELP search by over 40%.`,
    };
  }

  try {
    const prompt = `You are the NAIRAHELP Business Assistant for Nigerian artisans and skilled entrepreneurs.
Generate marketing assets for:
Business Name: ${businessName}
Service: ${serviceName}
Location: Port Harcourt, Rivers State
Promotion: ${discount} discount

Output ONLY a JSON object:
{
  "whatsappBroadcast": "Persuasive WhatsApp broadcast message with emojis and local Nigerian hospitality tone",
  "socialMediaCaption": "Instagram/Twitter caption with local hashtags",
  "advice": "1 actionable business growth tip"
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch (err) {
    console.warn('Gemini marketing generation fallback triggered:', err);
  }

  return {
    whatsappBroadcast: `👋 Hello! *${businessName}* is offering ${discount} off on ${serviceName}. Book via NAIRAHELP today!`,
    socialMediaCaption: `Top-rated ${serviceName} in Port Harcourt by ${businessName}. Verified on NAIRAHELP! #PortHarcourt`,
    advice: `Respond to new booking requests within 10 minutes to maintain your fast-response trust badge.`,
  };
}

// ------------------------------------------------------------------
// SECURE AI FINANCIAL ASSISTANT (PII-FREE, NIGERIAN CONTEXT, NON-PROMISSORY)
// ------------------------------------------------------------------
export async function generateFinancialGuidance(
  userQuestion: string,
  sanitizedMetrics: {
    monthlyIncome: number;
    monthlyExpenses: number;
    monthlySavings: number;
    topExpenseCategory: string;
    topExpenseAmount: number;
    activeGoalsCount: number;
    totalGoalTarget: number;
    totalGoalSaved: number;
  }
): Promise<AiFinancialAdvisorResponse> {
  const remaining = Math.max(
    0,
    sanitizedMetrics.monthlyIncome - sanitizedMetrics.monthlyExpenses - sanitizedMetrics.monthlySavings
  );
  const disclaimer =
    'Educational & Calculation Notice: NAIRAHELP provides budgeting calculations and financial literacy tools. We are not a licensed bank, lender, or investment advisor, and we do not guarantee investment returns or financial outcomes.';

  const fallback: AiFinancialAdvisorResponse = {
    classification: 'Budget Recommendation',
    headline: `Your top spending area is ${sanitizedMetrics.topExpenseCategory} (₦${sanitizedMetrics.topExpenseAmount.toLocaleString()})`,
    explanation: `Based on your tracked monthly income of ₦${sanitizedMetrics.monthlyIncome.toLocaleString()} and expenses of ₦${sanitizedMetrics.monthlyExpenses.toLocaleString()}, you currently allocate ₦${sanitizedMetrics.monthlySavings.toLocaleString()} toward savings and have an unallocated buffer of ₦${remaining.toLocaleString()}. In Nigeria's current cost-of-living climate, buying non-perishable food staples in bulk at local markets (e.g., Oil Mill or Mile 3 Market) and tracking prepaid electricity/fuel weekly helps protect your emergency reserve.`,
    actionSteps: [
      `Keep ${sanitizedMetrics.topExpenseCategory} within 80% of your monthly category limit to prevent mid-month cashflow pressure.`,
      `Set aside your ₦${sanitizedMetrics.monthlySavings.toLocaleString()} savings target immediately when income arrives before discretionary spending.`,
      `Maintain a dedicated Rent & Emergency reserve so annual housing or equipment repairs never require high-interest informal loans.`,
    ],
    calculatedFigures: [
      { label: 'Tracked Monthly Income', valueNaira: `₦${sanitizedMetrics.monthlyIncome.toLocaleString()}` },
      { label: 'Tracked Monthly Expenses', valueNaira: `₦${sanitizedMetrics.monthlyExpenses.toLocaleString()}` },
      { label: 'Planned Monthly Savings', valueNaira: `₦${sanitizedMetrics.monthlySavings.toLocaleString()}` },
      { label: 'Unallocated Buffer', valueNaira: `₦${remaining.toLocaleString()}` },
    ],
    regulatoryDisclaimer: disclaimer,
  };

  if (!aiClient) {
    return fallback;
  }

  try {
    // Notice: Zero PII (no name, no NIN, no phone, no email, no bank account) is sent to Gemini!
    const prompt = `You are NAIRAHELP's responsible Nigerian Financial Literacy & Budgeting Assistant.
User Question: "${userQuestion}"

Anonymized Financial Summary (NGN / Naira):
- Monthly Income: ₦${sanitizedMetrics.monthlyIncome}
- Monthly Expenses: ₦${sanitizedMetrics.monthlyExpenses}
- Monthly Savings Allocation: ₦${sanitizedMetrics.monthlySavings}
- Remaining Unallocated Buffer: ₦${remaining}
- Highest Expense Category: ${sanitizedMetrics.topExpenseCategory} (₦${sanitizedMetrics.topExpenseAmount})
- Active Savings Goals: ${sanitizedMetrics.activeGoalsCount} (Saved ₦${sanitizedMetrics.totalGoalSaved} of ₦${sanitizedMetrics.totalGoalTarget})

Rules:
1. Clearly distinguish whether your answer is "Educational Information", "Financial Calculation", or "Budget Recommendation".
2. Use practical Nigerian context (Naira, bulk market buying, prepaid meter budgeting, rent reserve, side-hustle cashflow, SMEDAN/BOI resources).
3. NEVER promise investment returns, guaranteed income, or loan approvals. Do NOT shame the user for spending.

Output ONLY a valid JSON object matching this exact schema:
{
  "classification": "Educational Information" | "Financial Calculation" | "Budget Recommendation",
  "headline": "Short encouraging headline",
  "explanation": "Clear, practical 2-3 sentence explanation tailored to Nigerian realities",
  "actionSteps": ["step 1", "step 2", "step 3"],
  "calculatedFigures": [
    { "label": "Metric name", "valueNaira": "₦..." }
  ],
  "regulatoryDisclaimer": "${disclaimer}"
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        ...fallback,
        ...parsed,
        regulatoryDisclaimer: disclaimer,
      };
    }
    return fallback;
  } catch (err) {
    console.warn('Gemini financial guidance fallback triggered:', err);
    return fallback;
  }
}
