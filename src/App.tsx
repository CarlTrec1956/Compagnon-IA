import { useState, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon, Mic, Send, Smile, Brain, Moon as MoonIcon, Zap, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { GoogleGenAI } from "@google/genai";
import { cn } from './lib/utils';
import RobotFace from './components/RobotFace';

type Mood = 'happy' | 'thinking' | 'sleepy' | 'excited';
type Personality = 'standard' | 'sarcastic' | 'zen' | 'hyper';

interface PersonalityConfig {
  id: Personality;
  label: string;
  icon: React.ReactNode;
  description: string;
}

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export default function App() {
  const [mood, setMood] = useState<Mood>('happy');
  const [personality, setPersonality] = useState<Personality>('standard');
  const [isPersonalityMenuOpen, setIsPersonalityMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: "Salut Carl, je suis ton petit robot de poche. Dis-moi ce que tu veux tester: humeur, voix, ou conversation IA.",
    },
  ]);

  const personalities: PersonalityConfig[] = [
    { id: 'standard', label: 'Standard', icon: <Smile size={18} />, description: 'Amical et serviable' },
    { id: 'sarcastic', label: 'Sarcastique', icon: <Zap size={18} />, description: 'Un peu cynique mais brillant' },
    { id: 'zen', label: 'Zen', icon: <Brain size={18} />, description: 'Calme et philosophique' },
    { id: 'hyper', label: 'Hyper', icon: <Zap size={18} className="text-yellow-500" />, description: 'Énergie pure et emojis' },
  ];
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [status, setStatus] = useState('En écoute');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [pitch, setPitch] = useState(1);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const getSystemInstruction = () => {
    const personalityPrompts = {
      standard: "Tu es un compagnon robotique amical, poli et serviable. Tes réponses sont concises et chaleureuses.",
      sarcastic: "Tu es un robot sarcastique, cynique et plein d'esprit. Tu aimes te moquer gentiment de la condition humaine tout en restant brillant.",
      zen: "Tu es un robot zen, calme et philosophique. Tu parles avec sagesse, lenteur et tu encourages la pleine conscience.",
      hyper: "Tu es un robot hyperactif, surexcité et plein d'énergie ! Tu utilises beaucoup d'emojis, de majuscules et ton enthousiasme est contagieux !"
    };

    return `${personalityPrompts[personality]} Ton humeur actuelle est : ${getMoodLabel(mood)}. Réponds toujours en français.`;
  };

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      // Filter for French voices primarily, but keep others if needed
      const frenchVoices = availableVoices.filter(v => v.lang.startsWith('fr'));
      setVoices(frenchVoices.length > 0 ? frenchVoices : availableVoices);
      
      if (frenchVoices.length > 0 && !selectedVoiceURI) {
        // Try to find a good default French voice
        const defaultVoice = frenchVoices.find(v => v.name.includes('Google')) || frenchVoices[0];
        setSelectedVoiceURI(defaultVoice.voiceURI);
      }
    };

    loadVoices();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedVoiceURI]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const toggleTheme = () => setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));

  const handleMoodChange = (newMood: Mood) => {
    setMood(newMood);
  };

  const handlePersonalityChange = (p: Personality) => {
    setPersonality(p);
    setIsPersonalityMenuOpen(false);
    const intro = {
      standard: "Mode Standard activé. Comment puis-je t'aider aujourd'hui ?",
      sarcastic: "Oh, génial, un autre humain qui veut me parler. Je suis tout à toi, mortel.",
      zen: "La paix soit avec toi. Respirons ensemble dans le flux des données.",
      hyper: "OUI !!! C'EST PARTI !!! JE SUIS TROP PRÊT POUR TOUT CE QUE TU VEUX !!! 🚀✨🌈"
    };
    setMessages(prev => [...prev, { role: 'system', content: intro[p] }]);
    speak(intro[p]);
  };

  const getMoodLabel = (m: Mood) => {
    switch (m) {
      case 'happy': return 'normal';
      case 'thinking': return 'en réflexion';
      case 'sleepy': return 'repos';
      case 'excited': return 'excité';
    }
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    
    const selectedVoice = voices.find(v => v.voiceURI === selectedVoiceURI);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    } else {
      utterance.lang = 'fr-CA';
    }

    utterance.pitch = pitch;
    utterance.rate = personality === 'hyper' ? 1.2 : (personality === 'zen' ? 0.8 : 1);
    
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;

    const userMsg = inputValue.trim();
    const newMessages: Message[] = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setInputValue('');
    setStatus('Réponse…');
    setMood('thinking');

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: newMessages.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction: getSystemInstruction(),
          temperature: 0.7,
          topP: 0.95,
          topK: 40,
        }
      });

      const replyText = response.text || "Désolé, j'ai eu un petit bug dans mes circuits...";
      
      // Update mood based on sentiment or keywords (simple heuristic)
      if (replyText.includes('!') || replyText.includes('GENIAL')) setMood('excited');
      else if (replyText.length > 200) setMood('thinking');
      else setMood('happy');

      setStatus('Disponible');
      setMessages(prev => [...prev, { role: 'assistant', content: replyText }]);
      speak(replyText);
    } catch (error) {
      console.error("Gemini Error:", error);
      const errorMsg = "Oups, ma connexion à mon cerveau galactique a été coupée...";
      setMessages(prev => [...prev, { role: 'assistant', content: errorMsg }]);
      speak(errorMsg);
      setStatus('Erreur');
      setMood('sleepy');
    }
  };

  const handleVoice = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setMessages(prev => [...prev, { role: 'system', content: 'La reconnaissance vocale Web Speech n’est pas disponible dans ce navigateur Android.' }]);
      return;
    }

    const recognition = new SR();
    recognition.lang = 'fr-CA';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setStatus('Écoute…');
      setMood('excited');
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInputValue(transcript);
    };

    recognition.onerror = () => {
      setIsListening(false);
      setStatus('Micro indisponible');
      setMessages(prev => [...prev, { role: 'system', content: 'Le micro n’a pas répondu. Vérifie la permission du navigateur.' }]);
    };

    recognition.onend = () => {
      setIsListening(false);
      setStatus('Disponible');
    };

    recognition.start();
  };

  useEffect(() => {
    if (inputValue && isListening === false) {
      handleSubmit();
    }
  }, [inputValue, isListening]);

  const bodyVariants: any = {
    happy: { 
      y: 0,
      rotate: 0,
      transition: { 
        type: "spring",
        stiffness: 300,
        damping: 30
      }
    },
    excited: { 
      y: [0, -10, 0],
      rotate: 0,
      transition: { 
        y: { 
          duration: 0.4, 
          repeat: Infinity, 
          ease: "easeInOut" 
        }
      }
    },
    thinking: { 
      y: 0,
      rotate: [-1, 1, -1],
      transition: { 
        rotate: { duration: 2, repeat: Infinity, ease: "easeInOut" },
        y: { duration: 0.5 }
      }
    },
    sleepy: { 
      y: 0,
      rotate: 0,
      transition: { duration: 0.5 }
    }
  };

  return (
    <div className="max-w-[460px] mx-auto min-h-screen flex flex-col gap-4 p-4 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] bg-bg text-text transition-colors duration-300 relative">
      {/* Personality Dropdown - Floating Top Left */}
      <div className="absolute top-6 left-6 z-50">
        <button
          onClick={() => setIsPersonalityMenuOpen(!isPersonalityMenuOpen)}
          className={cn(
            "h-12 w-12 flex items-center justify-center rounded-2xl transition-all duration-300",
            "bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)]",
            "hover:bg-white/20 active:scale-95",
            isPersonalityMenuOpen && "ring-2 ring-primary border-primary/50"
          )}
          aria-label="Menu Personnalité"
        >
          <motion.div
            animate={{ rotate: isPersonalityMenuOpen ? 90 : 0 }}
            className="text-primary"
          >
            <Brain size={24} className="drop-shadow-[0_0_8px_rgba(79,152,163,0.8)]" />
          </motion.div>
        </button>

        <AnimatePresence>
          {isPersonalityMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 8, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute top-full left-0 w-48 bg-[#1c1b19]/90 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden p-2 flex flex-col gap-1"
            >
              {personalities.map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePersonalityChange(p.id)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 text-left group",
                    personality === p.id 
                      ? "bg-primary/20 text-primary border border-primary/30" 
                      : "hover:bg-white/5 text-text-muted hover:text-text"
                  )}
                >
                  <span className={cn(
                    "p-1.5 rounded-lg bg-white/5 group-hover:bg-white/10 transition-colors",
                    personality === p.id && "bg-primary/20 text-primary"
                  )}>
                    {p.icon}
                  </span>
                  <span className="text-sm font-medium">{p.label}</span>
                  {personality === p.id && (
                    <motion.div 
                      layoutId="active-dot"
                      className="ml-auto w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(79,152,163,1)]" 
                    />
                  )}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <header className="bg-surface border border-white/10 shadow-md rounded-lg p-4 pl-16 flex justify-between items-center mt-3">
        <div>
          <h1 className="text-lg font-bold">Compagnon IA Mobile</h1>
          <p className="text-sm text-text-muted">Prototype style LOOI</p>
        </div>
        <button
          onClick={toggleTheme}
          className="h-11 w-11 flex items-center justify-center bg-surface-2 rounded-full hover:translate-y-[-1px] transition-transform"
          aria-label="Changer le thème"
        >
          {theme === 'dark' ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} className="text-blue-600" />}
        </button>
      </header>

      <section className="bg-surface border border-white/10 shadow-md rounded-[1.6rem] p-5 relative min-h-[310px] grid place-items-center overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.1, 1],
            opacity: [0.32, 0.45, 0.32]
          }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute w-[230px] h-[230px] rounded-full bg-[radial-gradient(circle,rgba(79,152,163,0.32),transparent_68%)] blur-[10px]" 
        />
        
        <motion.div
          variants={bodyVariants}
          animate={mood}
          className={cn(
            "w-[230px] aspect-[1/1.15] rounded-[2rem] bg-gradient-to-b from-[#2b2a28] to-[#111] p-[18px] flex flex-col justify-between relative shadow-[0_20px_50px_rgba(0,0,0,0.45)]",
            "before:content-[''] before:absolute before:inset-[10px] before:rounded-[1.6rem] before:border before:border-white/10 before:pointer-events-none"
          )}
        >
          <RobotFace mood={mood} />
          
          <div className="flex justify-between gap-3 mt-4 text-sm text-text-muted">
            <span className="px-[0.8rem] py-[0.45rem] rounded-full bg-primary/15 text-text">{status}</span>
            <span>Humeur: {getMoodLabel(mood)}</span>
          </div>
        </motion.div>
      </section>

      <section className="bg-surface border border-white/10 shadow-md rounded-[1.6rem] p-5">
        <p className="text-sm text-text-muted mb-4">Voix et Audio</p>
        <div className="space-y-4 mb-6">
          <div className="space-y-2">
            <label className="text-xs font-medium text-text-muted">Profil Vocal</label>
            <select 
              value={selectedVoiceURI}
              onChange={(e) => setSelectedVoiceURI(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-surface-2 text-text border border-white/5 text-sm outline-none focus:border-primary/30"
            >
              {voices.map(v => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between">
              <label className="text-xs font-medium text-text-muted">Hauteur (Pitch)</label>
              <span className="text-xs text-primary font-mono">{pitch.toFixed(1)}</span>
            </div>
            <input 
              type="range" 
              min="0.5" 
              max="2" 
              step="0.1" 
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="w-full accent-primary"
            />
          </div>
        </div>

        <p className="text-sm text-text-muted mb-4">Humeurs et comportements</p>
        <div className="flex gap-2 flex-wrap mb-4">
          {(['happy', 'thinking', 'sleepy', 'excited'] as Mood[]).map(m => (
            <button
              key={m}
              onClick={() => handleMoodChange(m)}
              className={cn(
                "min-h-[44px] px-4 py-3 rounded-full bg-surface-2 text-text border border-white/5 transition-all hover:translate-y-[-1px]",
                mood === m && "bg-primary-highlight"
              )}
            >
              {m === 'happy' ? 'Normal' : m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
        <div className="text-[0.7rem] text-text-muted leading-relaxed">
          Le micro fonctionne avec Web Speech quand le navigateur Android le permet.
        </div>
        <ul className="mt-4 pl-[1.15rem] text-text-muted list-disc text-sm">
          <li>Voix Android via Web Speech API.</li>
          <li>Installable en PWA sur Android.</li>
          <li>Optimisé pour Samsung S25 / S9+.</li>
        </ul>
      </section>

      <section className="flex-1 flex flex-col gap-3 max-h-[32vh] overflow-auto pr-1">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.article
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "bg-surface border border-white/5 shadow-md rounded-[1.2rem] p-4",
                msg.role === 'user' && "bg-primary/15"
              )}
            >
              <span className="block text-[0.7rem] uppercase tracking-wider text-text-muted mb-1.5">
                {msg.role === 'assistant' ? 'Compagnon' : (msg.role === 'user' ? 'Toi' : 'Système')}
              </span>
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
        <div ref={chatEndRef} />
      </section>

      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {[
          "Raconte une blague",
          "Comment tu te sens ?",
          "Aide-moi à organiser ma journée"
        ].map(suggestion => (
          <button
            key={suggestion}
            onClick={() => {
              setInputValue(suggestion);
            }}
            className="whitespace-nowrap min-h-[44px] px-4 py-3 bg-surface-2 text-text border border-white/5 rounded-full text-sm hover:bg-primary-highlight transition-colors"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="bg-surface border border-white/10 shadow-md rounded-[1.4rem] p-3 grid grid-cols-[1fr_auto_auto] gap-2 sticky bottom-0 mb-3">
        <input
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          className="h-12 border-none outline-none bg-surface-2 text-text px-4 rounded-full"
          placeholder="Écris à ton compagnon…"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={handleVoice}
          className={cn(
            "h-12 w-12 flex items-center justify-center bg-surface-2 rounded-full transition-transform hover:translate-y-[-1px]",
            isListening && "bg-primary text-white animate-pulse"
          )}
          aria-label="Parler"
        >
          <Mic size={20} />
        </button>
        <button
          type="submit"
          className="h-12 px-4 flex items-center justify-center bg-primary text-white rounded-full transition-transform hover:translate-y-[-1px]"
          aria-label="Envoyer"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
