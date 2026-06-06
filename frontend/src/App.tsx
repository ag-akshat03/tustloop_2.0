import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldAlert, 
  MessageSquare, 
  Send, 
  Database, 
  Terminal, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle, 
  User, 
  Sliders,
  Package,
  Clock,
  TrendingDown,
  UserCheck,
  Trash2,
  Plus,
  Compass,
  Zap,
  TrendingUp,
  Fingerprint,
  Heart,
  BadgeAlert,
  Percent,
  Check,
  History,
  Activity,
  AlertCircle
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface Message {
  sender: 'USER' | 'SYSTEM' | 'SUPERVISOR';
  text: string;
  timestamp: Date;
  isNotification?: boolean;
}

interface LogEntry {
  timestamp: string;
  type: 'INGRESS' | 'ROUTING' | 'OVERRIDE' | 'DECISION' | 'AUDIT' | 'RECOVERY';
  message: string;
  data?: any;
}

interface Order {
  platform: 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO' | 'UNKNOWN';
  orderId: string;
  productName: string;
  price: number;
  status: 'PLACED' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'DELAYED';
  currentLocation: string;
  estimatedDelivery: string;
  carrier: string;
}

interface TimelineEvent {
  channel: 'EMAIL' | 'WHATSAPP' | 'CHATBOT' | 'SMS';
  timestamp: string;
  sender: 'USER' | 'SYSTEM';
  text: string;
}

const PLATFORM_COLORS = {
  AMAZON: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', accent: 'bg-orange-500', name: 'Amazon Assistant' },
  FLIPKART: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', accent: 'bg-blue-500', name: 'Flipkart Assistant' },
  MYNTRA: { bg: 'bg-pink-500/10', border: 'border-pink-500/30', text: 'text-pink-400', accent: 'bg-pink-500', name: 'Myntra Assistant' },
  MEESHO: { bg: 'bg-fuchsia-500/10', border: 'border-fuchsia-500/30', text: 'text-fuchsia-400', accent: 'bg-fuchsia-500', name: 'Meesho Assistant' },
  UNKNOWN: { bg: 'bg-slate-500/10', border: 'border-slate-500/30', text: 'text-slate-400', accent: 'bg-indigo-500', name: 'Trustloop Helper' }
};

const MOOD_EMOJIS = {
  HAPPY: '🟢 HAPPY',
  CONCERNED: '🟡 CONCERNED',
  FRUSTRATED: '🟠 FRUSTRATED',
  AT_RISK: '🔴 AT RISK',
  CHURN: '💀 CHURNED'
};

const MOOD_CLASSES = {
  HAPPY: 'text-green-400 bg-green-500/10 border-green-500/30 glow-green',
  CONCERNED: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
  FRUSTRATED: 'text-orange-400 bg-orange-500/10 border-orange-500/30',
  AT_RISK: 'text-red-400 bg-red-500/10 border-red-500/30 glow-red animate-pulse-ring',
  CHURN: 'text-red-600 bg-red-950/20 border-red-900/40'
};

export default function App() {
  const [conversationId, setConversationId] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState<string>('');
  const [ingressValue, setIngressValue] = useState<string>('');
  const [apiKey, setApiKey] = useState<string>('');
  const [humanAgentOnline, setHumanAgentOnline] = useState<boolean>(true);
  
  // Diagnostics & System Metrics
  const [systemStatus, setSystemStatus] = useState<string>('SYSTEM IDLE');
  const [similarityScore, setSimilarityScore] = useState<number>(0);
  const [emotionalDelta, setEmotionalDelta] = useState<number>(0);
  const [calibratedConfidence, setCalibratedConfidence] = useState<number>(1.0);
  const [confidenceOverridden, setConfidenceOverridden] = useState<boolean>(false);
  const [compositeRisk, setCompositeRisk] = useState<number>(0);
  const [riskHistory, setRiskHistory] = useState<Array<{ turn: string; risk: number }>>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [activePlatform, setActivePlatform] = useState<keyof typeof PLATFORM_COLORS>('UNKNOWN');
  const [activeOrderId, setActiveOrderId] = useState<string>('UNKNOWN');

  // Trustloop 2.0 State variables
  const [trustScore, setTrustScore] = useState<number>(100);
  const [trustLevel, setTrustLevel] = useState<string>('HEALTHY');
  const [escalationProb, setEscalationProb] = useState<number>(0);
  const [customerTier, setCustomerTier] = useState<string>('STANDARD');
  const [customerSpend, setCustomerSpend] = useState<number>(2500);
  const [customerRefunds, setCustomerRefunds] = useState<number>(0);
  const [fraudRisk, setFraudRisk] = useState<number>(0.05);
  const [fraudExplanations, setFraudExplanations] = useState<string[]>(['No anomalies detected.']);
  const [riskReasons, setRiskReasons] = useState<Array<{ factor: string; impact: number }>>([]);
  const [resolutionSteps, setResolutionSteps] = useState<string[]>([]);
  const [resolutionIndex, setResolutionIndex] = useState<number>(0);
  const [crossChannelTimeline, setCrossChannelTimeline] = useState<TimelineEvent[]>([]);
  const [recoveryTriggered, setRecoveryTriggered] = useState<boolean>(false);
  const [activeRecovery, setActiveRecovery] = useState<{ action: string; value: string } | null>(null);
  
  // Executive Analytics state
  const [analytics, setAnalytics] = useState({
    supportCostSaved: 125000,
    preventedEscalations: 428,
    averageTrustScore: 81,
    recoverySuccessRate: 72,
    churnRisk: 14,
    trustHeatmap: {
      AMAZON: 88,
      FLIPKART: 81,
      MYNTRA: 78,
      MEESHO: 64
    }
  });

  // Database State
  const [orders, setOrders] = useState<Order[]>([]);
  const [newOrder, setNewOrder] = useState<Partial<Order>>({
    platform: 'AMAZON',
    orderId: '',
    productName: '',
    price: 999,
    status: 'SHIPPED',
    currentLocation: '',
    estimatedDelivery: new Date(Date.now() + 3*24*60*60*1000).toISOString().split('T')[0],
    carrier: 'BlueDart'
  });

  // Client twin profile customization form
  const [profileForm, setProfileForm] = useState({
    userId: 'DEMO_USER_1',
    totalSpend: 2500,
    ordersCount: 3,
    refundHistory: 0,
    membershipTier: 'STANDARD' as 'VIP' | 'GOLD' | 'STANDARD'
  });

  const chatEndRef = useRef<HTMLDivElement>(null);

  // Initial Seed
  useEffect(() => {
    const session = 'session-' + Math.random().toString(36).substring(2, 9);
    setConversationId(session);
    fetchOrders();
    fetchAnalytics();
    addLog('SYSTEM', 'AUDIT', `Trustloop 2.0 Live. Initialized session workspace: ${session}`);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const addLog = (tag: string, type: LogEntry['type'], message: string, data?: any) => {
    setLogs(prev => [
      {
        timestamp: new Date().toLocaleTimeString(),
        type,
        message,
        data
      },
      ...prev
    ]);
  };

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/tracker/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/chat/analytics');
      if (res.ok) {
        const data = await res.json();
        setAnalytics(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const saveCustomerProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/chat/customer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileForm)
      });
      if (res.ok) {
        addLog('SYSTEM', 'AUDIT', `Customer Profile synced. ID: ${profileForm.userId} Tier: ${profileForm.membershipTier}`);
        alert(`Loyalty profile updated for ${profileForm.userId}!`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetSession = async () => {
    if (!conversationId) return;
    try {
      setSystemStatus('RESETTING STATE');
      await fetch('/api/chat/session/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId })
      });
      setMessages([]);
      setInputValue('');
      setIngressValue('');
      setSimilarityScore(0);
      setEmotionalDelta(0);
      setCalibratedConfidence(1.0);
      setConfidenceOverridden(false);
      setCompositeRisk(0);
      setRiskHistory([]);
      setActivePlatform('UNKNOWN');
      setActiveOrderId('UNKNOWN');
      
      // Reset trust states
      setTrustScore(100);
      setTrustLevel('HEALTHY');
      setEscalationProb(0);
      setCustomerTier('STANDARD');
      setCustomerSpend(2500);
      setCustomerRefunds(0);
      setFraudRisk(0.05);
      setFraudExplanations(['No anomalies detected.']);
      setRiskReasons([]);
      setResolutionSteps([]);
      setResolutionIndex(0);
      setCrossChannelTimeline([]);
      setRecoveryTriggered(false);
      setActiveRecovery(null);

      fetchAnalytics();
      addLog('SYSTEM', 'DECISION', `Session context & sliding buffers cleared.`);
      setSystemStatus('SYSTEM IDLE');
    } catch (err) {
      console.error(err);
      setSystemStatus('ERROR');
    }
  };

  const submitApiKey = async () => {
    try {
      setSystemStatus('SAVING CONFIG');
      const res = await fetch('/api/chat/config/apikey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey })
      });
      if (res.ok) {
        addLog('SYSTEM', 'AUDIT', apiKey ? 'Secure API key loaded. Real LLM agents active.' : 'Switched to local deterministic simulation mode.');
        alert(apiKey ? 'OpenAI API Key synchronized!' : 'Switched to simulation mode.');
      }
      setSystemStatus('SYSTEM IDLE');
    } catch (err) {
      console.error(err);
    }
  };

  const submitIngress = async (textToIngress?: string) => {
    const rawText = textToIngress || ingressValue;
    if (!rawText.trim()) return;

    try {
      setSystemStatus('PARSING INGRESS');
      addLog('SUPERVISOR', 'INGRESS', `Ingesting raw notification hook...`);
      
      setMessages(prev => [...prev, {
        sender: 'USER',
        text: `[INGESTED NOTIFICATION]: "${rawText}"`,
        timestamp: new Date(),
        isNotification: true
      }]);

      const res = await fetch('/api/chat/ingress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId, rawNotification: rawText })
      });

      if (res.ok) {
        const data = await res.json();
        setActivePlatform(data.parsed.platform);
        setActiveOrderId(data.parsed.orderId);
        
        addLog('SUPERVISOR', 'INGRESS', `Resolved: Platform: ${data.parsed.platform} | OrderId: ${data.parsed.orderId}`);

        setMessages(prev => [...prev, {
          sender: 'SYSTEM',
          text: `🛡️ [Trustloop Sync]: E-commerce notification parsed. Synced platform: ${data.parsed.platform}. Synced order ID: ${data.parsed.orderId}. Logistics Location: ${data.parsed.currentLocation}.`,
          timestamp: new Date()
        }]);

        fetchOrders();
        fetchAnalytics();
      }
      setIngressValue('');
      setSystemStatus('SYSTEM IDLE');
    } catch (err) {
      console.error(err);
      setSystemStatus('ERROR');
    }
  };

  const sendMessage = async (overrideText?: string) => {
    const text = overrideText || inputValue;
    if (!text.trim()) return;

    setMessages(prev => [...prev, { sender: 'USER', text, timestamp: new Date() }]);
    if (!overrideText) setInputValue('');

    try {
      setSystemStatus('PROCESSING GENERATION');
      addLog('SUPERVISOR', 'ROUTING', `Processing message through Trust Score & Predication pipelines...`);

      const res = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId,
          text,
          humanOnline: humanAgentOnline
        })
      });

      if (res.ok) {
        const data = await res.json();
        const { action, payload } = data;
        const diagnostics = payload.diagnostics;

        // Update Trustloop 2.0 diagnostics state variables
        setSimilarityScore(diagnostics.similarityScore);
        setEmotionalDelta(diagnostics.emotionalDelta);
        setCalibratedConfidence(diagnostics.calibratedConfidence);
        setConfidenceOverridden(diagnostics.confidenceOverridden);
        setCompositeRisk(diagnostics.currentRisk);
        
        setTrustScore(diagnostics.trustScore);
        setTrustLevel(diagnostics.trustLevel);
        setEscalationProb(diagnostics.escalationProbability);
        setCustomerTier(diagnostics.customerTier);
        setCustomerSpend(diagnostics.customerSpend);
        setCustomerRefunds(diagnostics.customerRefunds);
        setFraudRisk(diagnostics.fraudRiskScore);
        setFraudExplanations(diagnostics.fraudExplanations);
        setRiskReasons(diagnostics.riskReasons);
        setResolutionSteps(diagnostics.resolutionSteps);
        setResolutionIndex(diagnostics.resolutionActiveIndex);
        setCrossChannelTimeline(diagnostics.crossChannelTimeline);
        setRecoveryTriggered(diagnostics.recoveryTriggered);

        if (diagnostics.recoveryAction && diagnostics.recoveryAction.action !== 'NONE') {
          setActiveRecovery(diagnostics.recoveryAction);
          addLog('SUPERVISOR', 'RECOVERY', `Autonomous recovery action triggered: [${diagnostics.recoveryAction.action}] - ${diagnostics.recoveryAction.value}`);
        }

        if (diagnostics.platform) setActivePlatform(diagnostics.platform);
        if (diagnostics.orderId) setActiveOrderId(diagnostics.orderId);

        setRiskHistory(prev => [
          ...prev, 
          { turn: `T-${prev.length + 1}`, risk: diagnostics.currentRisk }
        ]);

        addLog('SUPERVISOR', 'ROUTING', `Evaluated action: [${action}] | Risk: ${diagnostics.currentRisk}% | Trust Score: ${diagnostics.trustScore}`);
        
        if (diagnostics.confidenceOverridden) {
          addLog('SUPERVISOR', 'OVERRIDE', `Calibration Override Loop triggered! ${diagnostics.overrideReason}`);
        }

        setMessages(prev => [...prev, {
          sender: action === 'ESCALATE' && humanAgentOnline ? 'SUPERVISOR' : 'SYSTEM',
          text: payload.systemMessage,
          timestamp: new Date()
        }]);

        fetchAnalytics();
        setSystemStatus(`ROUTED [${action}]`);
      } else {
        setSystemStatus('API ERROR');
      }
    } catch (err) {
      console.error(err);
      setSystemStatus('ERROR');
    }
  };

  const runPreset = async (presetId: number) => {
    await resetSession();
    
    if (presetId === 1) {
      // Normal Order Query
      addLog('SYSTEM', 'DECISION', 'Seeding Preset 1: Standard Amazon Delivery Status Query');
      await submitIngress("Amazon notification: Your shipment AMZ-40392 for Sony Headphones arrived at Mumbai Hub. Estimated delivery is in 2 days.");
      setTimeout(() => sendMessage("Where is my package? Is it shipped?"), 1200);
    } 
    else if (presetId === 2) {
      // Ambiguous query
      addLog('SYSTEM', 'DECISION', 'Seeding Preset 2: Ambiguous Order Query');
      setTimeout(() => sendMessage("when will my order arrive? I want to know details."), 500);
    } 
    else if (presetId === 3) {
      // Growing Frustration
      addLog('SYSTEM', 'DECISION', 'Seeding Preset 3: Growing Meesho Frustration');
      await submitIngress("Meesho update: Order ME_9921 for Saree is stuck at Kolkata Sorting Yard.");
      setTimeout(() => sendMessage("My order has been stuck at Kolkata for days, when is it coming?"), 1000);
      setTimeout(() => {
        setInputValue("This is ridiculous, why is it delayed? I need it today!");
      }, 3000);
    } 
    else if (presetId === 4) {
      // Repetition loop
      addLog('SYSTEM', 'DECISION', 'Seeding Preset 4: Repetitive Complaint Loop');
      await submitIngress("Flipkart Order FK-88291 for Phone is delayed at Delhi Hub due to local weather.");
      
      setTimeout(() => sendMessage("My phone FK-88291 is late. Why?"), 1000);
      setTimeout(() => {
        setMessages(prev => [...prev, {
          sender: 'USER',
          text: "My phone FK-88291 is late. Why?",
          timestamp: new Date()
        }]);
        setMessages(prev => [...prev, {
          sender: 'SYSTEM',
          text: "The delivery is currently delayed at the Delhi Hub due to bad weather restrictions.",
          timestamp: new Date()
        }]);
        sendMessage("My phone FK-88291 is late. Why?");
      }, 2500);
    }
    else if (presetId === 5) {
      // Graceful degradation offline
      addLog('SYSTEM', 'DECISION', 'Seeding Preset 5: Support Offline Graceful Degradation');
      setHumanAgentOnline(false);
      
      // Update custom customer profile to VIP
      setProfileForm({
        userId: 'DEMO_USER_1',
        totalSpend: 25000,
        ordersCount: 15,
        refundHistory: 0,
        membershipTier: 'VIP'
      });
      await fetch('/api/chat/customer/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'DEMO_USER_1',
          totalSpend: 25000,
          ordersCount: 15,
          refundHistory: 0,
          membershipTier: 'VIP'
        })
      });

      await submitIngress("Ekart Update: We tried reaching you for shipment FMPP3383426070.");
      setTimeout(() => sendMessage("I received delivery failure but I am at home! Cancel and refund my money right now!"), 1000);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrder.orderId || !newOrder.productName) {
      alert('Order ID and Product Name are required');
      return;
    }
    try {
      const res = await fetch('/api/tracker/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newOrder,
          trackingHistory: [
            { timestamp: new Date().toISOString(), location: newOrder.currentLocation || 'Warehouse', description: 'Order created in logistics dashboard.' }
          ]
        })
      });
      if (res.ok) {
        addLog('SYSTEM', 'AUDIT', `Added new order ${newOrder.orderId} to logistics database.`);
        fetchOrders();
        setNewOrder({
          platform: 'AMAZON',
          orderId: '',
          productName: '',
          price: 999,
          status: 'SHIPPED',
          currentLocation: '',
          estimatedDelivery: new Date(Date.now() + 3*24*60*60*1000).toISOString().split('T')[0],
          carrier: 'BlueDart'
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    try {
      const res = await fetch(`/api/tracker/orders/${id}`, { method: 'DELETE' });
      if (res.status === 204) {
        addLog('SYSTEM', 'AUDIT', `Deleted order ${id} from logistics database.`);
        fetchOrders();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Circular gauge drawing helper
  const renderCircularProgress = (value: number, max: number, label: string, colorClass: string, isPercentage = true) => {
    const percentage = Math.min(100, Math.max(0, (value / max) * 100));
    const radius = 30;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (percentage / 100) * circumference;

    return (
      <div className="flex flex-col items-center p-2 rounded-xl bg-slate-900/40 border border-slate-800/60 glass-card">
        <div className="relative w-16 h-16">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="32" cy="32" r={radius} className="stroke-slate-800" strokeWidth="4" fill="transparent" />
            <circle cx="32" cy="32" r={radius} className={`stroke-current ${colorClass} transition-all duration-500 ease-out`} strokeWidth="4" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} strokeLinecap="round" fill="transparent" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-bold font-mono text-white">
              {isPercentage ? `${Math.round(percentage)}%` : value}
            </span>
          </div>
        </div>
        <span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-slate-400 text-center">
          {label}
        </span>
      </div>
    );
  };

  // Recharts Pie Chart Data for Issue Types
  const pieData = [
    { name: 'Refund Delay', value: 40, color: '#f43f5e' },
    { name: 'Shipping Delay', value: 35, color: '#f59e0b' },
    { name: 'Wrong Item', value: 15, color: '#3b82f6' },
    { name: 'Other', value: 10, color: '#10b981' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col overflow-hidden text-slate-100 selection:bg-indigo-500/20">
      
      {/* Top Banner Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-50 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 glow-indigo">
            <ShieldAlert size={24} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
              TRUSTLOOP 2.0
              <span className="px-2 py-0.5 text-[9px] font-medium bg-green-500/20 text-green-300 rounded border border-green-500/30 animate-pulse">
                TRUST OPERATING SYSTEM
              </span>
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">Real-Time Risk Prediction, Trust Protection & Autonomous Recovery Plan Gateway</p>
          </div>
        </div>

        {/* Demo Preset Controllers */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
            <Sliders size={12} /> Test Scenarios:
          </span>
          <button onClick={() => runPreset(1)} className="px-2.5 py-1.5 text-[10px] font-bold rounded bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 text-orange-400 transition">
            1. Normal AMZ
          </button>
          <button onClick={() => runPreset(2)} className="px-2.5 py-1.5 text-[10px] font-bold rounded bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 transition">
            2. Clarify Route
          </button>
          <button onClick={() => runPreset(3)} className="px-2.5 py-1.5 text-[10px] font-bold rounded bg-fuchsia-500/10 hover:bg-fuchsia-500/20 border border-fuchsia-500/30 text-fuchsia-400 transition">
            3. Frustrated Meesho
          </button>
          <button onClick={() => runPreset(4)} className="px-2.5 py-1.5 text-[10px] font-bold rounded bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 transition">
            4. Repetition Loop
          </button>
          <button onClick={() => runPreset(5)} className="px-2.5 py-1.5 text-[10px] font-bold rounded bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 transition">
            5. VIP Offline Recovery
          </button>
          <button onClick={resetSession} className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-white transition ml-1" title="Reset Context Cache">
            <RefreshCw size={14} />
          </button>
        </div>
      </header>

      {/* Global Config Settings Bar */}
      <section className="bg-slate-900/40 border-b border-slate-900/60 px-6 py-1.5 flex flex-wrap gap-4 items-center justify-between text-[11px] text-slate-400 shrink-0">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping"></span>
            <span className="font-mono text-slate-300">SESSION: {conversationId}</span>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input type="checkbox" checked={humanAgentOnline} onChange={(e) => setHumanAgentOnline(e.target.checked)} className="rounded bg-slate-950 border-slate-800 text-indigo-600 focus:ring-0 focus:ring-offset-0 w-3 h-3" />
              <span className="flex items-center gap-1">
                <UserCheck size={11} className={humanAgentOnline ? 'text-green-400' : 'text-slate-500'} />
                Human Agent Support Online
              </span>
            </label>
          </div>
        </div>

        {/* API Key Loader */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-slate-400">OpenAI API Key:</span>
          <input type="password" placeholder="sk-proj-... (Optional Simulation)" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="px-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-slate-300 w-40 text-[10px] focus:outline-none focus:border-indigo-500/50" />
          <button onClick={submitApiKey} className="px-2 py-0.5 rounded bg-indigo-600 text-white font-bold hover:bg-indigo-500 transition text-[10px]">Apply</button>
        </div>
      </section>

      {/* 3-COLUMN OPERATIONS COMMAND CENTER LAYOUT */}
      <main className="flex-1 flex flex-col xl:flex-row overflow-hidden">
        
        {/* COLUMN 1: LIVE CONVERSATIONS (Timeline, Channel Active Chat) */}
        <section className="xl:w-[28%] border-r border-slate-900 bg-slate-950 flex flex-col overflow-hidden">
          
          <div className={`px-4 py-2.5 border-b border-slate-900 flex justify-between items-center transition-all ${PLATFORM_COLORS[activePlatform].bg} ${PLATFORM_COLORS[activePlatform].border} shrink-0`}>
            <div className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${PLATFORM_COLORS[activePlatform].accent} animate-pulse-ring`}></div>
              <span className="text-xs font-bold font-mono text-white uppercase tracking-wider">
                {PLATFORM_COLORS[activePlatform].name}
              </span>
            </div>
            <span className="text-[10px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-300">
              ID: {activeOrderId}
            </span>
          </div>

          {/* SMS / Ingress Webhook Simulator */}
          <div className="p-3 bg-slate-900/20 border-b border-slate-900 flex flex-col gap-1.5 shrink-0">
            <label className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
              <Package size={11} className="text-indigo-400" />
              Ingest Notification SMS/Webhook Hook:
            </label>
            <div className="flex gap-2">
              <input type="text" value={ingressValue} onChange={(e) => setIngressValue(e.target.value)} placeholder="e.g. Ekart Update: shipment FMPP3383426070. Please call." className="flex-1 px-2.5 py-1.5 text-[11px] rounded bg-slate-900/60 border border-slate-800 text-slate-200 placeholder:text-slate-600 focus:outline-none" onKeyDown={(e) => e.key === 'Enter' && submitIngress()} />
              <button onClick={() => submitIngress()} className="px-2 py-1.5 text-[10px] font-bold bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 rounded border border-indigo-500/30 transition flex items-center gap-1"><Plus size={11} /> Ingest</button>
            </div>
          </div>

          {/* Customer Support Chat logs */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-[200px] mx-auto space-y-2 opacity-50">
                <div className="p-3 rounded-full bg-slate-900/50 text-indigo-400 border border-slate-850"><MessageSquare size={24} /></div>
                <h3 className="text-xs font-bold text-slate-200">Session Idle</h3>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Pasted an SMS or select a preset to populate details and begin.
                </p>
              </div>
            ) : (
              messages.map((msg, index) => {
                const isUser = msg.sender === 'USER';
                const isSupervisor = msg.sender === 'SUPERVISOR';
                const isNotification = msg.isNotification;
                
                let bubbleClass = 'bg-slate-900/50 border border-slate-850 text-slate-200';
                let alignment = 'justify-start';
                let avatar = '🤖';

                if (isUser) {
                  bubbleClass = isNotification 
                    ? 'bg-amber-500/5 border border-amber-500/25 text-amber-300 italic text-[11px]' 
                    : 'bg-indigo-600/10 border border-indigo-500/25 text-indigo-200';
                  alignment = 'justify-end flex-row-reverse';
                  avatar = isNotification ? '📢' : '👤';
                } else if (isSupervisor) {
                  bubbleClass = 'bg-red-500/10 border border-red-500/25 text-red-200';
                  avatar = '🛡️';
                }

                return (
                  <div key={index} className={`flex gap-2 items-start ${alignment}`}>
                    <div className="w-6 h-6 rounded-full border border-slate-800 bg-slate-900 flex items-center justify-center shrink-0 text-[10px] font-bold">
                      {avatar}
                    </div>
                    <div className={`rounded-lg px-3 py-2 text-xs leading-normal ${bubbleClass}`}>
                      <p>{msg.text}</p>
                      <span className="block mt-0.5 text-[8px] text-slate-500 text-right">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat text input */}
          <div className="p-3 border-t border-slate-900 bg-slate-950/40 shrink-0">
            <div className="flex gap-2">
              <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} placeholder="Type message..." className="flex-1 px-3 py-2 rounded bg-slate-900/60 border border-slate-800 text-xs text-slate-100 focus:outline-none" onKeyDown={(e) => e.key === 'Enter' && sendMessage()} disabled={messages.length === 0} />
              <button onClick={() => sendMessage()} className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded transition flex items-center justify-center disabled:bg-slate-900 disabled:text-slate-600" disabled={messages.length === 0 || !inputValue.trim()}><Send size={14} /></button>
            </div>
          </div>

          {/* Cross-Channel History Timeline */}
          <div className="border-t border-slate-900 bg-slate-950 p-4 shrink-0 flex flex-col h-40">
            <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
              <History size={12} className="text-indigo-400" />
              Unified Cross-Channel History Memory
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {crossChannelTimeline.length === 0 ? (
                <div className="text-[10px] text-slate-600 italic text-center pt-4">Awaiting customer profile resolution...</div>
              ) : (
                crossChannelTimeline.map((item, idx) => (
                  <div key={idx} className="text-[10px] border-b border-slate-900 pb-1.5 last:border-0 last:pb-0">
                    <div className="flex justify-between items-center text-[9px] mb-0.5">
                      <span className="font-mono text-indigo-400 font-semibold">[{item.channel}]</span>
                      <span className="text-slate-500">{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className="text-slate-300 font-medium leading-relaxed">
                      <span className="font-bold text-slate-400 mr-1">{item.sender === 'USER' ? 'User:' : 'Agent:'}</span>
                      {item.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

        </section>

        {/* COLUMN 2: CUSTOMER DIGITAL TWIN (Mood, Explainable Risks, Agentic Planner) */}
        <section className="xl:w-[32%] border-r border-slate-900 bg-slate-950 flex flex-col overflow-hidden">
          
          <div className="px-4 py-3 border-b border-slate-900 bg-slate-950/50 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold font-mono text-white uppercase tracking-wider flex items-center gap-1.5">
              <Activity size={14} className="text-indigo-400" />
              Customer Digital Twin Model
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Real-Time State</span>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-4">
            
            {/* Customer Mood State Machine Widget */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 text-center flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">
                Active Mood State Machine
              </span>
              <div className={`px-4 py-2 text-sm font-extrabold uppercase rounded-lg border tracking-wide ${MOOD_CLASSES[trustLevel as keyof typeof MOOD_CLASSES] || MOOD_CLASSES.HAPPY}`}>
                {MOOD_EMOJIS[trustLevel as keyof typeof MOOD_EMOJIS] || MOOD_EMOJIS.HAPPY}
              </div>
              <div className="mt-2.5 text-[10px] text-slate-400 flex items-center justify-between gap-4 w-full border-t border-slate-800/60 pt-2 font-mono">
                <span>Tier: <strong className="text-indigo-300 font-bold">{customerTier}</strong></span>
                <span>Spend: <strong className="text-slate-200">₹{customerSpend}</strong></span>
                <span>Refunds: <strong className="text-red-400">{customerRefunds}</strong></span>
              </div>
            </div>

            {/* Explainable AI: Risk Explanation Builder */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2.5 flex items-center gap-1">
                <Fingerprint size={12} className="text-red-400" />
                Explainable Risk Contributors
              </h3>
              <div className="space-y-2">
                {riskReasons.length === 0 ? (
                  <div className="text-[10px] text-slate-600 italic">No active risk deductions calculated. Status stable.</div>
                ) : (
                  riskReasons.map((reason, idx) => (
                    <div key={idx} className="flex flex-col gap-1">
                      <div className="flex justify-between text-[10px] font-semibold text-slate-300">
                        <span>{reason.factor} Factor impact</span>
                        <span className="text-red-400 font-mono">+{reason.impact}%</span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-1">
                        <div className="bg-red-500 h-1 rounded-full transition-all" style={{ width: `${reason.impact}%` }}></div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Agentic Resolution Planner checklist */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3.5 flex items-center gap-1.5">
                <Compass size={12} className="text-indigo-400" />
                Agentic Resolution Planner
              </h3>
              {resolutionSteps.length === 0 ? (
                <div className="text-[10px] text-slate-600 italic">Awaiting issue classification to generate resolution checklist.</div>
              ) : (
                <div className="space-y-3 font-mono text-[10px]">
                  {resolutionSteps.map((step, idx) => {
                    const isCompleted = idx < resolutionIndex;
                    const isActive = idx === resolutionIndex;
                    
                    return (
                      <div key={idx} className="flex items-start gap-2.5">
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          isCompleted ? 'bg-green-500/10 border-green-500/30 text-green-400' :
                          isActive ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400 animate-pulse' :
                          'bg-slate-900 border-slate-800 text-slate-600'
                        }`}>
                          {isCompleted ? <Check size={10} strokeWidth={3} /> : (idx + 1)}
                        </div>
                        <span className={`leading-relaxed ${
                          isCompleted ? 'text-slate-400 line-through' :
                          isActive ? 'text-white font-bold' :
                          'text-slate-500'
                        }`}>
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Profile Customizer (Demo controls) */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center gap-1">
                <Sliders size={12} className="text-indigo-400" />
                Customize Active Customer Profile
              </h3>
              <form onSubmit={saveCustomerProfile} className="space-y-2 text-[10px]">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Total Spend (₹):</span>
                    <input type="number" value={profileForm.totalSpend} onChange={(e) => setProfileForm({...profileForm, totalSpend: Number(e.target.value)})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Order Count:</span>
                    <input type="number" value={profileForm.ordersCount} onChange={(e) => setProfileForm({...profileForm, ordersCount: Number(e.target.value)})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Loyalty Tier:</span>
                    <select value={profileForm.membershipTier} onChange={(e) => setProfileForm({...profileForm, membershipTier: e.target.value as any})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]">
                      <option value="STANDARD">STANDARD</option>
                      <option value="GOLD">GOLD</option>
                      <option value="VIP">VIP</option>
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-slate-500">Past Refunds:</span>
                    <input type="number" value={profileForm.refundHistory} onChange={(e) => setProfileForm({...profileForm, refundHistory: Number(e.target.value)})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[10px]" />
                  </div>
                </div>
                <button type="submit" className="w-full py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded text-[10px] transition">
                  Save Loyalty Parameters
                </button>
              </form>
            </div>

          </div>

        </section>

        {/* COLUMN 3: EXECUTIVE TRUST METRICS DASHBOARD */}
        <section className="xl:w-[40%] bg-slate-900/10 flex flex-col overflow-hidden">
          
          <div className="px-4 py-3 border-b border-slate-900 bg-slate-950/50 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold font-mono text-white uppercase tracking-wider flex items-center gap-1.5">
              <Activity size={14} className="text-indigo-400" />
              Executive Trust Dashboard
            </span>
            <span className="text-[10px] text-slate-500 font-mono">Real-Time OS Status</span>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-4">
            
            {/* First Row: CTS & Escalation Probability */}
            <div className="grid grid-cols-2 gap-4">
              
              {/* Customer Trust Score (CTS) Gauge */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/40 text-center flex flex-col items-center justify-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Customer Trust Score
                </span>
                
                {/* Large CTS Ring */}
                <div className="relative w-24 h-24 my-1">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="48" cy="48" r="34" className="stroke-slate-800" strokeWidth="6" fill="transparent" />
                    <circle cx="48" cy="48" r="34" className={`stroke-current transition-all duration-500 ${
                      trustScore >= 80 ? 'text-green-500 glow-green' :
                      trustScore >= 60 ? 'text-yellow-500' :
                      trustScore >= 40 ? 'text-orange-500' :
                      'text-red-500 glow-red animate-pulse'
                    }`} strokeWidth="6" strokeDasharray={2 * Math.PI * 34} strokeDashoffset={(2 * Math.PI * 34) * (1 - trustScore / 100)} strokeLinecap="round" fill="transparent" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold font-mono text-white">{trustScore}</span>
                    <span className="text-[8px] font-bold text-slate-400 mt-0.5">{trustLevel}</span>
                  </div>
                </div>
                
                <span className="text-[9px] text-slate-500 font-mono">Continuous trust index</span>
              </div>

              {/* Escalation Probability Widget */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/40 text-center flex flex-col items-center justify-center">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Escalation Probability
                </span>

                <div className="relative w-24 h-24 my-1">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="48" cy="48" r="34" className="stroke-slate-800" strokeWidth="6" fill="transparent" />
                    <circle cx="48" cy="48" r="34" className={`stroke-current transition-all duration-500 ${
                      escalationProb >= 0.70 ? 'text-red-500 glow-red animate-pulse' :
                      escalationProb >= 0.40 ? 'text-yellow-500' :
                      'text-green-500'
                    }`} strokeWidth="6" strokeDasharray={2 * Math.PI * 34} strokeDashoffset={(2 * Math.PI * 34) * (1 - escalationProb)} strokeLinecap="round" fill="transparent" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-extrabold font-mono text-white">{Math.round(escalationProb * 100)}%</span>
                    <span className="text-[8px] font-bold text-slate-400 mt-0.5">FORECASTED</span>
                  </div>
                </div>

                <span className="text-[9px] text-slate-500 font-mono">Risk index threshold</span>
              </div>

            </div>

            {/* Second Row: Fraud Risk & Issue Type Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Fraud Risk Indicator */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/40 flex flex-col justify-between">
                <div className="flex justify-between items-center border-b border-slate-800 pb-1.5 mb-1.5">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Fingerprint size={10} className="text-red-400" />
                    Fraud Risk Index
                  </span>
                  <span className={`text-[10px] font-bold ${fraudRisk >= 0.75 ? 'text-red-500' : 'text-green-400'}`}>
                    {Math.round(fraudRisk * 100)}%
                  </span>
                </div>
                
                <div className="space-y-1.5 flex-1 max-h-[80px] overflow-y-auto pr-1">
                  {fraudExplanations.map((exp, idx) => (
                    <div key={idx} className="flex gap-1.5 items-start text-[9px] text-slate-400 leading-tight">
                      <AlertCircle size={8} className="text-red-400 shrink-0 mt-0.5" />
                      <span>{exp}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Issue Cause Breakdown Pie Chart */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/40 flex items-center justify-between gap-4">
                <div className="w-18 h-18 shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={18} outerRadius={30} paddingAngle={2} dataKey="value">
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-1">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Issue Breakdown</span>
                  {pieData.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center text-[9px]">
                      <span className="flex items-center gap-1 text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                        {item.name}
                      </span>
                      <span className="font-mono font-bold text-slate-200">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Executive Analytics Metrics Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/40 text-center">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">Support Saved</span>
                <span className="text-xs font-bold text-emerald-400 font-mono">₹{analytics.supportCostSaved.toLocaleString()}</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/40 text-center">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">Prevented Esc.</span>
                <span className="text-xs font-bold text-indigo-400 font-mono">{analytics.preventedEscalations}</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/40 text-center">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">Recovery Rate</span>
                <span className="text-xs font-bold text-blue-400 font-mono">{analytics.recoverySuccessRate}%</span>
              </div>
              <div className="p-3 rounded-xl border border-slate-800 bg-slate-900/40 text-center">
                <span className="text-[8px] font-bold text-slate-500 uppercase tracking-wider block mb-0.5">Churn Risk</span>
                <span className="text-xs font-bold text-red-400 font-mono">{analytics.churnRisk}%</span>
              </div>
            </div>

            {/* Platform Trust Heatmap Grid */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center justify-between">
                <span>Platform Trust Score Heatmap</span>
                <span className="font-mono text-[9px] text-slate-500">Live Health</span>
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <div className="p-2.5 rounded-lg bg-orange-500/5 border border-orange-500/20">
                  <span className="text-[9px] font-bold text-orange-400 block mb-0.5">Amazon</span>
                  <span className="text-sm font-black text-white font-mono">{analytics.trustHeatmap.AMAZON}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-blue-500/5 border border-blue-500/20">
                  <span className="text-[9px] font-bold text-blue-400 block mb-0.5">Flipkart</span>
                  <span className="text-sm font-black text-white font-mono">{analytics.trustHeatmap.FLIPKART}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-pink-500/5 border border-pink-500/20">
                  <span className="text-[9px] font-bold text-pink-400 block mb-0.5">Myntra</span>
                  <span className="text-sm font-black text-white font-mono">{analytics.trustHeatmap.MYNTRA}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-fuchsia-500/5 border border-fuchsia-500/20">
                  <span className="text-[9px] font-bold text-fuchsia-400 block mb-0.5">Meesho</span>
                  <span className="text-sm font-black text-white font-mono">{analytics.trustHeatmap.MEESHO}</span>
                </div>
              </div>
            </div>

            {/* Autonomous Recovery feed updates */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 flex flex-col h-40">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2 flex items-center justify-between">
                <span>Autonomous Recovery Feed Log</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              </h3>
              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 font-mono text-[9px] text-slate-400">
                {activeRecovery ? (
                  <div className="p-2 rounded bg-emerald-950/20 border border-emerald-900/40 text-emerald-300">
                    <span className="font-bold uppercase tracking-wider block mb-0.5">Active Recovery: [{activeRecovery.action}]</span>
                    {activeRecovery.value}
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-600 italic text-center pt-6">No recovery codes triggered in this session.</div>
                )}
                {recoveryTriggered && !activeRecovery && (
                  <div className="p-2 rounded bg-slate-950 border border-slate-900 text-slate-500">
                    Prior recovery plan processed in session.
                  </div>
                )}
              </div>
            </div>

            {/* Live Logistics Database Mock Manager (Minified for space) */}
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40">
              <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-300 flex items-center gap-1">
                  <Database size={11} className="text-indigo-400" />
                  Logistics Mock database editor
                </h3>
              </div>
              
              <form onSubmit={handleCreateOrder} className="grid grid-cols-2 gap-2 mb-3 text-[9px] p-2 bg-slate-950 rounded border border-slate-900">
                <div className="flex flex-col gap-0.5">
                  <span className="text-slate-500">Order ID:</span>
                  <input type="text" required placeholder="FK-9911" value={newOrder.orderId} onChange={(e) => setNewOrder({...newOrder, orderId: e.target.value})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-slate-500">Product Name:</span>
                  <input type="text" required placeholder="Saree" value={newOrder.productName} onChange={(e) => setNewOrder({...newOrder, productName: e.target.value})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300" />
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-slate-500">Platform:</span>
                  <select value={newOrder.platform} onChange={(e) => setNewOrder({...newOrder, platform: e.target.value as any})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300">
                    <option value="AMAZON">AMAZON</option>
                    <option value="FLIPKART">FLIPKART</option>
                    <option value="MYNTRA">MYNTRA</option>
                    <option value="MEESHO">MEESHO</option>
                  </select>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-slate-500">Status:</span>
                  <select value={newOrder.status} onChange={(e) => setNewOrder({...newOrder, status: e.target.value as any})} className="p-1 rounded bg-slate-900 border border-slate-800 text-slate-300">
                    <option value="PLACED">PLACED</option>
                    <option value="SHIPPED">SHIPPED</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="DELAYED">DELAYED</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <button type="submit" className="w-full py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition">Add Mock Order</button>
                </div>
              </form>
            </div>

          </div>

        </section>

      </main>

      {/* FOOTER: SYSTEM LOGS CONSOLE */}
      <footer className="h-44 border-t border-slate-900 bg-slate-950 shrink-0 flex flex-col overflow-hidden">
        <div className="px-6 py-1.5 border-b border-slate-900 bg-slate-950 flex justify-between items-center shrink-0 text-[10px]">
          <span className="text-slate-400 flex items-center gap-1.5 uppercase font-extrabold tracking-widest font-mono">
            <Terminal size={12} className="text-indigo-400" />
            Command Center Supervisor Logs Terminal
          </span>
          <button onClick={() => setLogs([])} className="text-slate-600 hover:text-slate-300 text-[9px] transition">Clear Terminal</button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 pr-6 font-mono text-[10px]">
          {logs.length === 0 ? (
            <div className="text-slate-700 italic text-center pt-8">Console logs empty. Trigger events to print logs here.</div>
          ) : (
            logs.map((log, index) => {
              let typeColor = 'text-indigo-400';
              if (log.type === 'INGRESS') typeColor = 'text-amber-400';
              if (log.type === 'ROUTING') typeColor = 'text-blue-400';
              if (log.type === 'OVERRIDE') typeColor = 'text-red-400';
              if (log.type === 'RECOVERY') typeColor = 'text-emerald-400';
              if (log.type === 'AUDIT') typeColor = 'text-green-400';

              return (
                <div key={index} className="border-b border-slate-900 pb-1.5 last:border-b-0">
                  <span className="text-slate-650 mr-2">[{log.timestamp}]</span>
                  <span className={`${typeColor} font-bold mr-2`}>[{log.type}]</span>
                  <span className="text-slate-300">{log.message}</span>
                  {log.data && (
                    <pre className="mt-1 p-1 rounded bg-slate-900/40 text-[9px] text-slate-400 overflow-x-auto border border-slate-900/60 max-w-full">
                      {JSON.stringify(log.data, null, 2)}
                    </pre>
                  )}
                </div>
              );
            })
          )}
        </div>
      </footer>
      
    </div>
  );
}
