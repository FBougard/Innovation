import React, { useState, useRef } from 'react';
import { Mic, FileText, Download, Plus, Trash2, Play, Pause, RefreshCw, AudioLines } from 'lucide-react';
import { DEFAULT_SEGMENT, DEFAULT_SETTINGS, ProjectSettings, Segment, VoiceGender, VoiceStyle, GenerationResult } from './types';
import { generateAudio, generateScript } from './services/gemini';
import { Button } from './components/Button';
import { Input, Select } from './components/Input';

// Simple ID generator to avoid external dependencies like uuid
const generateId = () => Math.random().toString(36).substr(2, 9);

export default function App() {
  const [settings, setSettings] = useState<ProjectSettings>(DEFAULT_SETTINGS);
  const [segments, setSegments] = useState<Segment[]>([{ ...DEFAULT_SEGMENT, id: generateId() }]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleAddSegment = () => {
    setSegments([...segments, { ...DEFAULT_SEGMENT, id: generateId(), start: '00:00', end: '00:00' }]);
  };

  const handleRemoveSegment = (id: string) => {
    if (segments.length > 1) {
      setSegments(segments.filter(s => s.id !== id));
    }
  };

  const handleSegmentChange = (id: string, field: keyof Segment, value: string) => {
    setSegments(segments.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setResult(null);
    try {
      // Step 1: Generate Script
      const script = await generateScript(settings, segments);
      
      // Step 2: Generate Audio
      const audioBlob = await generateAudio(script, settings);
      const audioUrl = URL.createObjectURL(audioBlob);

      setResult({
        script,
        audioBlob,
        audioUrl
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : "An unknown error occurred");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !result?.audioUrl) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleDownloadText = () => {
    if (!result?.script) return;
    const element = document.createElement("a");
    const file = new Blob([result.script], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = "script_narration.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleDownloadAudio = () => {
    if (!result?.audioUrl) return;
    const element = document.createElement("a");
    element.href = result.audioUrl;
    // Note: The prompt asked for .mp4, but we are generating a WAV file from raw PCM.
    // Naming it .wav ensures compatibility with all players.
    element.download = "narration_audio.wav"; 
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-6 md:p-12">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <header className="flex items-center space-x-4 border-b border-slate-800 pb-6">
          <div className="p-3 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20">
            <AudioLines className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white tracking-tight">ProNarrator Studio</h1>
            <p className="text-slate-400 mt-1">AI-Powered Production Assistant for Professional Voiceovers</p>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-2 gap-10">
           {/* Left Column: Inputs */}
           <div className="space-y-8">
              {/* Settings Card */}
              <section className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800 backdrop-blur-sm">
                 <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                    <span className="w-1.5 h-6 bg-indigo-500 rounded-full mr-3"></span>
                    Project Configuration
                 </h2>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Input 
                      label="Video Type" 
                      value={settings.videoType} 
                      onChange={(e) => setSettings({...settings, videoType: e.target.value})}
                    />
                    <Input 
                      label="Target Audience" 
                      value={settings.targetAudience} 
                      onChange={(e) => setSettings({...settings, targetAudience: e.target.value})}
                    />
                    <Select 
                      label="Language" 
                      value={settings.language} 
                      onChange={(e) => setSettings({...settings, language: e.target.value})}
                    >
                      <option value="Français">Français</option>
                      <option value="English">English</option>
                      <option value="Español">Español</option>
                      <option value="Deutsch">Deutsch</option>
                    </Select>
                     <div className="grid grid-cols-2 gap-4">
                        <Select 
                          label="Voice Gender" 
                          value={settings.voiceGender}
                          onChange={(e) => setSettings({...settings, voiceGender: e.target.value as VoiceGender})}
                        >
                          <option value={VoiceGender.MALE}>{VoiceGender.MALE}</option>
                          <option value={VoiceGender.FEMALE}>{VoiceGender.FEMALE}</option>
                        </Select>
                        <Select 
                          label="Voice Style" 
                          value={settings.voiceStyle}
                          onChange={(e) => setSettings({...settings, voiceStyle: e.target.value as VoiceStyle})}
                        >
                          <option value={VoiceStyle.PROFESSIONAL}>{VoiceStyle.PROFESSIONAL}</option>
                          <option value={VoiceStyle.PEDAGOGIC}>{VoiceStyle.PEDAGOGIC}</option>
                          <option value={VoiceStyle.DYNAMIC}>{VoiceStyle.DYNAMIC}</option>
                          <option value={VoiceStyle.CORPORATE}>{VoiceStyle.CORPORATE}</option>
                        </Select>
                     </div>
                 </div>
              </section>

              {/* Segments Card */}
              <section className="bg-slate-900/50 rounded-2xl p-6 border border-slate-800 backdrop-blur-sm">
                <div className="flex justify-between items-center mb-6">
                   <h2 className="text-xl font-semibold text-white flex items-center">
                      <span className="w-1.5 h-6 bg-teal-500 rounded-full mr-3"></span>
                      Timeline Segments
                   </h2>
                   <Button size="sm" variant="secondary" onClick={handleAddSegment}>
                      <Plus className="w-4 h-4 mr-2" />
                      Add Segment
                   </Button>
                </div>
                
                <div className="space-y-4">
                  {segments.map((segment, index) => (
                    <div key={segment.id} className="p-4 bg-slate-800/50 rounded-xl border border-slate-700/50 relative group transition-all hover:border-slate-600">
                      <div className="flex items-start gap-4">
                        <div className="flex-none w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-sm font-medium text-slate-300">
                          {index + 1}
                        </div>
                        <div className="flex-1 space-y-4">
                           <div className="flex gap-4">
                              <Input 
                                placeholder="00:00" 
                                className="w-24 text-center font-mono"
                                value={segment.start}
                                onChange={(e) => handleSegmentChange(segment.id, 'start', e.target.value)}
                              />
                              <span className="text-slate-500 self-center">to</span>
                              <Input 
                                placeholder="00:15" 
                                className="w-24 text-center font-mono"
                                value={segment.end}
                                onChange={(e) => handleSegmentChange(segment.id, 'end', e.target.value)}
                              />
                           </div>
                           <Input 
                              placeholder="Keywords (e.g., Innovation, AI, Growth, Future...)" 
                              value={segment.keywords}
                              onChange={(e) => handleSegmentChange(segment.id, 'keywords', e.target.value)}
                           />
                        </div>
                        {segments.length > 1 && (
                          <button 
                            onClick={() => handleRemoveSegment(segment.id)}
                            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                            title="Remove segment"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <Button 
                className="w-full h-14 text-lg shadow-indigo-500/25" 
                size="lg" 
                onClick={handleGenerate} 
                isLoading={isGenerating}
              >
                {!isGenerating && <Mic className="w-5 h-5 mr-2" />}
                Generate Script & Audio
              </Button>
           </div>

           {/* Right Column: Output */}
           <div className="space-y-8">
              <section className="bg-slate-900 rounded-2xl p-6 border border-slate-800 h-full min-h-[500px] flex flex-col">
                <h2 className="text-xl font-semibold text-white mb-6 flex items-center">
                    <span className="w-1.5 h-6 bg-rose-500 rounded-full mr-3"></span>
                    Production Output
                 </h2>

                 {result ? (
                   <div className="flex-1 flex flex-col space-y-6">
                      {/* Audio Player Box */}
                      {result.audioUrl && (
                        <div className="bg-slate-800 rounded-xl p-6 border border-slate-700 flex flex-col items-center justify-center space-y-4">
                           <div className="w-full flex items-center gap-4">
                              <button 
                                onClick={togglePlay}
                                className="w-12 h-12 flex items-center justify-center rounded-full bg-indigo-500 hover:bg-indigo-600 text-white transition-all shadow-lg shadow-indigo-500/30"
                              >
                                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
                              </button>
                              <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                                 {/* Simple visualizer logic - just pulsing when playing since we don't have waveform data yet */}
                                 <div className={`h-full bg-indigo-500 transition-all duration-300 ${isPlaying ? 'animate-pulse w-full' : 'w-0'}`}></div>
                              </div>
                              <span className="text-xs font-mono text-slate-400">Preview</span>
                           </div>
                           <audio 
                             ref={audioRef} 
                             src={result.audioUrl} 
                             onEnded={() => setIsPlaying(false)}
                             className="hidden" 
                           />
                        </div>
                      )}

                      {/* Script Display */}
                      <div className="flex-1 bg-slate-950 rounded-xl p-6 border border-slate-800 overflow-auto relative group max-h-[400px]">
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button 
                            onClick={handleDownloadText}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
                            title="Download Text"
                           >
                              <FileText className="w-4 h-4" />
                           </button>
                        </div>
                        <pre className="whitespace-pre-wrap font-sans text-slate-300 leading-relaxed text-sm">
                          {result.script}
                        </pre>
                      </div>

                      {/* Action Buttons */}
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        <Button variant="outline" onClick={handleDownloadText}>
                          <FileText className="w-4 h-4 mr-2" />
                          Download Script (.txt)
                        </Button>
                        <Button variant="primary" onClick={handleDownloadAudio}>
                          <Download className="w-4 h-4 mr-2" />
                          Download Audio (.wav)
                        </Button>
                      </div>
                   </div>
                 ) : (
                   <div className="flex-1 flex flex-col items-center justify-center text-slate-500 space-y-4 border-2 border-dashed border-slate-800 rounded-xl m-4">
                      <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center">
                        <RefreshCw className="w-8 h-8 text-slate-600" />
                      </div>
                      <p className="text-center max-w-xs">
                        Configure your segments and click generate to produce professional narration assets.
                      </p>
                   </div>
                 )}
              </section>
           </div>
        </main>
      </div>
    </div>
  );
}