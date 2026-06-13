/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { GameEmbedContainer } from "./components/GameEmbedContainer";
import { Sparkles, BookOpen, Copy, Check, Leaf } from "lucide-react";
import gameConfig from "./game-config.json";

export default function App() {
  const [unlockedCode, setUnlockedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const handleGameWon = (rewardCode: string) => {
    setUnlockedCode(rewardCode);
  };

  const copyToClipboard = () => {
    if (!unlockedCode) return;
    navigator.clipboard.writeText(unlockedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#140b07] text-[#fbf1dc] flex flex-col justify-between selection:bg-[#df9f1b] selection:text-black overflow-x-hidden font-sans">
      
      {/* Ancient Scribe Header */}
      <header className="w-full bg-[#241a13] border-b-4 border-[#5d4037] shadow-2xl px-6 py-4 z-10 relative">
        <div className="absolute inset-0 bg-[#2b5115]/10 pointer-events-none" />
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 relative">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#2e4a20] border-2 border-[#b58c54] flex items-center justify-center shadow-[0_4px_10px_rgba(0,0,0,0.4)]">
              <BookOpen className="w-5 h-5 text-[#fbc02d]" />
            </div>
            <div>
              <h1 className="text-xl font-serif font-black tracking-widest text-[#fde047] uppercase drop-shadow">
                Yudistira: Time Quest
              </h1>
              <p className="text-[10px] font-sans tracking-widest text-[#4ade80] uppercase font-black flex items-center gap-1">
                <Leaf className="w-3 h-3 text-[#4ade80] fill-[#4ade80]" />
                <span>NASKAH KUNO LILUSH 2026 EDITION</span>
              </p>
            </div>
          </div>

          {unlockedCode && (
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-[#2e4a20]/25 backdrop-blur-md border-2 border-[#b58c54] text-xs font-serif shadow-inner">
              <Sparkles className="w-4 h-4 text-[#fbc02d] animate-pulse" />
              <span className="text-[#fbf1dc] font-bold">Berkah Aksara Terbuka:</span>
              <span className="font-bold text-[#fde047] bg-[#451a03] px-2.5 py-1 rounded-md border border-[#856142]">{unlockedCode}</span>
              <button
                onClick={copyToClipboard}
                className="p-1 rounded bg-[#5d4037] hover:bg-[#6e4e44] border border-[#b58c54] text-[#fde047] active:scale-90 transition-all cursor-pointer"
                title="Salin Sandi"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Arcade Sanctuary Section */}
      <main className="flex-1 flex flex-col items-center justify-center w-full px-4 py-10 relative">
        {/* Soft background ambient glows resembling mystical forest fireflies */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-[#2e4a20]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#eab308]/5 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full flex justify-center relative z-10">
          <GameEmbedContainer onGameWon={handleGameWon} />
        </div>
      </main>

      {/* Cozy Historical Archives Footer */}
      <footer className="w-full bg-[#1b110b] border-t-4 border-[#5d4037] py-8 px-6 text-center text-[#8c7456] font-serif text-[11.5px] relative">
        <div className="absolute inset-0 bg-[#2b5115]/5 pointer-events-none" />
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-start gap-6 relative">
          <div className="text-left max-w-lg">
            <span className="text-[#fde047] font-black block mb-2 tracking-wider flex items-center gap-1.5">
              <Leaf className="w-4 h-4 text-[#4ade80]" />
              <span>KITAB SEJARAH AMARTA</span>
            </span>
            <p className="leading-relaxed text-[#beb09c] font-sans text-xs">
              Yudistira terlempar ke dalam hutan suci purba Amarta yang penuh kabut magis. 
              Satu-satunya cara baginya untuk mengembalikan kerangka waktu adalah memurnikan <span className="text-[#fde047] font-bold">Sengkuni Warden</span> 
              menggunakan aksara suci alam <span className="text-[#4ade80] font-bold">{gameConfig.player.attack_type}</span>!
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5 text-right font-sans text-xs">
            <div className="flex items-center gap-1 text-[#fbc02d] uppercase font-black text-[10px]">
              <span>MURAL INTERAKTIF PENELITI</span>
            </div>
            <span className="text-[#8c7456]">© 2026 Yudistira Amarta Corporation. Dilindungi Hak Cipta Aksara Lilush.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
