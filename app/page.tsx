'use client';

import { useState, useEffect } from "react";
import Link from 'next/link';

export default function Home() {
  const [authState, setAuthState] = useState<{ status: string, user?: any }>({ status: 'loading' });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  // Setup Form
  const [setupData, setSetupData] = useState({
    username: '', password: '', company_name: 'Binu Hygienic Products'
  });

  // Voice Test State
  const [voiceStatus, setVoiceStatus] = useState("Disconnected");
  const [transcript, setTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    checkAuth();
    if (window.electronAPI) {
      window.electronAPI.onVoiceData((event: any, data: any) => {
        try {
          const cleanData = data.toString().trim();
          if (!cleanData.startsWith('{')) return;
          const parsed = JSON.parse(cleanData);
          if (parsed.status) setVoiceStatus(parsed.status);
          if (parsed.partial) setTranscript(parsed.partial);
          if (parsed.text && parsed.text.length > 0) {
            setTranscript(prev => prev + ". " + parsed.text);
          }
        } catch (e) {
          console.error("Parse error", e);
        }
      });
    }
  }, []);

  async function checkAuth() {
    if (window.electronAPI) {
      const res = await window.electronAPI.checkAuthStatus();
      setAuthState(res);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (window.electronAPI) {
      const res = await window.electronAPI.login({ username, password });
      if (res.success) {
        setAuthState({ status: 'logged_in', user: res.user });
      } else {
        setError(res.message);
      }
    }
  }

  async function handleSetup(e: React.FormEvent) {
    e.preventDefault();
    if (window.electronAPI) {
      const res = await window.electronAPI.createInitialAdmin({
        username: setupData.username,
        password: setupData.password,
        profile: { company_name: setupData.company_name }
      });
      if (res.success) {
        setAuthState({ status: 'logged_in', user: res.user });
      } else {
        setError(res.message);
      }
    }
  }

  async function handleLogout() {
    if (window.electronAPI) {
      await window.electronAPI.logout();
      checkAuth();
    }
  }

  const toggleMic = () => {
    if (window.electronAPI) {
      const action = isListening ? "stop_listening" : "start_listening";
      window.electronAPI.sendInvoice({ action });
      setIsListening(!isListening);
    }
  };

  if (authState.status === 'loading') {
    return <div className="p-10 text-white">Loading Security...</div>;
  }

  // --- 1. FIRST TIME SETUP ---
  if (authState.status === 'first_launch') {
    return (
      <div className="p-10 bg-gray-900 min-h-screen text-white">
        <h1 className="text-3xl font-bold mb-6 text-blue-400">Welcome to Invoicer - Initial Setup</h1>
        <p className="mb-8 text-gray-400">Please create your Admin account and enter business details.</p>
        <form onSubmit={handleSetup} className="max-w-md space-y-4">
          <div>
            <label className="block mb-1">Admin Username</label>
            <input className="w-full bg-gray-800 p-2 rounded" value={setupData.username} onChange={e => setSetupData({...setupData, username: e.target.value})} required />
          </div>
          <div>
            <label className="block mb-1">Admin Password</label>
            <input className="w-full bg-gray-800 p-2 rounded" type="password" value={setupData.password} onChange={e => setSetupData({...setupData, password: e.target.value})} required />
          </div>
          <div>
            <label className="block mb-1">Company Name</label>
            <input className="w-full bg-gray-800 p-2 rounded" value={setupData.company_name} onChange={e => setSetupData({...setupData, company_name: e.target.value})} required />
          </div>
          <button type="submit" className="bg-blue-600 px-6 py-2 rounded font-bold hover:bg-blue-500">Finish Setup</button>
          {error && <p className="text-red-500">{error}</p>}
        </form>
      </div>
    );
  }

  // --- 2. LOGIN SCREEN ---
  if (authState.status === 'logged_out') {
    return (
      <div className="p-10 bg-gray-900 min-h-screen text-white flex flex-col items-center justify-center">
        <div className="p-8 bg-gray-800 rounded-xl border border-gray-700 w-full max-w-sm">
          <h1 className="text-2xl font-bold mb-6 text-center">Login Required</h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Username</label>
              <input className="w-full bg-gray-900 p-2 rounded" value={username} onChange={e => setUsername(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm mb-1">Password</label>
              <input className="w-full bg-gray-900 p-2 rounded" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="w-full bg-blue-600 py-2 rounded font-bold">Login</button>
            {error && <p className="text-red-500 text-sm">{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  // --- 3. MAIN APP (LOGGED IN) ---
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8 gap-8 font-sans bg-gray-900 text-white">
      <div className="w-full flex justify-between items-center max-w-4xl">
         <p className="text-xs text-gray-500 uppercase tracking-widest">Logged in as: <span className="text-blue-400">{authState.user?.username} ({authState.user?.role})</span></p>
         <button onClick={handleLogout} className="text-xs text-red-400 hover:underline">Logout</button>
      </div>

      <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
        Invoicer Home
      </h1>

      <button
        onClick={toggleMic}
        className={`px-8 py-4 rounded-full font-bold text-lg transition-all ${isListening ? "bg-red-600" : "bg-blue-600"}`}
      >
        {isListening ? "⏹ Stop Microphone" : "🎤 Start Microphone"}
      </button>

      <div className="w-full max-w-2xl p-6 bg-white/5 rounded-2xl border border-white/10 min-h-[100px]">
        <p className="text-gray-500 text-xs uppercase mb-2">Transcript</p>
        <p className="text-lg font-light text-gray-100">{transcript || "Waiting for voice..."}</p>
      </div>

      <div className="flex gap-10 border-t border-gray-700 pt-8 w-full max-w-2xl justify-center">
        <Link href="/admin" className="text-blue-400 hover:underline">Admin Panel</Link>
        <Link href="/invoice" className="text-blue-400 hover:underline">Create Invoice</Link>
      </div>
    </div>
  );
}
