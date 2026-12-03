import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, MessageCircle, Mic, Send, Volume2, X } from 'lucide-react';
import { bookingApi } from '../../api/bookingApi';
import { useParkAI } from './ParkAIContext';
import {
  formatAvailabilityResponse,
  formatBookingsResponse,
  formatParkingResponse,
  getVoiceAssistantCopy,
  parseVoiceCommand,
  SUPPORTED_VOICE_LANGUAGES,
} from './voiceAssistant';

export function ParkAIVoiceAssistant() {
  const navigate = useNavigate();
  const {
    destination,
    setDestination,
    searchDestination,
  } = useParkAI();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [status, setStatus] = useState('idle');
  const [messages, setMessages] = useState([
    { role: 'assistant', text: getVoiceAssistantCopy('en-IN').greeting },
  ]);
  const [error, setError] = useState('');
  const recognitionRef = useRef(null);
  const messageListRef = useRef(null);
  const copy = getVoiceAssistantCopy(language);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    window.speechSynthesis?.cancel();
  }, []);

  const speak = (text, speechLanguage = language) => {
    const speechCopy = getVoiceAssistantCopy(speechLanguage);
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setError(speechCopy.speechUnavailable);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    utterance.lang = speechLanguage;
    utterance.onstart = () => setStatus('speaking');
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => {
      setStatus('idle');
      setError(speechCopy.speechUnavailable);
    };
    window.speechSynthesis.speak(utterance);
  };

  const respond = (text) => {
    setMessages((items) => [...items, { role: 'assistant', text }]);
    speak(text);
  };

  const runSearch = async (target, preference) => {
    const query = target?.trim() || destination;
    if (!query) {
      respond(copy.noDestination);
      return null;
    }

    setStatus('processing');
    setError('');
    const results = await searchDestination(query, { preference });
    setDestination(query);
    if (!results) {
      const message = copy.searchFailed;
      respond(message);
      return null;
    }
    return results;
  };

  const executeCommand = async (command) => {
    const trimmed = command.trim();
    if (!trimmed) {
      setStatus('idle');
      return;
    }
    setMessages((items) => [...items, { role: 'user', text: trimmed }]);
    setInput('');
    setError('');
    setStatus('processing');

    const parsed = parseVoiceCommand(trimmed, destination, language);
    if (parsed.intent === 'unsupported_destination') {
      setStatus('idle');
      respond(copy.unknownLocation);
      return;
    }
    if (parsed.intent === 'help') {
      setStatus('idle');
      respond(copy.help);
      return;
    }

    if (parsed.intent === 'bookings') {
      try {
        const bookings = await bookingApi.getMyBookings();
        const upcoming = bookings.filter(
          (booking) => booking.status === 'active' && new Date(booking.end_time).getTime() > Date.now()
        );
        setStatus('idle');
        if (!upcoming.length) {
          respond(copy.noBookings);
          return;
        }
        respond(formatBookingsResponse(upcoming, language));
      } catch (requestError) {
        const message = requestError?.response?.status === 401
          ? copy.signIn
          : copy.bookingError;
        setStatus('idle');
        respond(message);
      }
      return;
    }

    if (parsed.intent === 'navigate') {
      if (parsed.destination && parsed.destination !== destination) {
        const results = await runSearch(parsed.destination, parsed.preference);
        if (!results) return;
      }
      setStatus('idle');
      navigate('/navigation');
      respond(copy.mapOpened);
      return;
    }

    if (parsed.intent === 'search' || parsed.intent === 'availability') {
      const results = await runSearch(parsed.destination, parsed.preference);
      if (!results) return;
      setStatus('idle');
      if (parsed.intent === 'availability') {
        respond(formatAvailabilityResponse(results, language));
        return;
      }
      respond(formatParkingResponse(results, language));
      return;
    }

    setStatus('idle');
    respond(copy.help);
  };

  const handleListen = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setError(copy.voiceUnsupported);
      return;
    }

    setError('');
    const recognition = new Recognition();
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setStatus('listening');
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setStatus('processing');
      executeCommand(transcript);
    };
    recognition.onerror = (event) => {
      setStatus('idle');
      setError(event.error === 'not-allowed'
        ? copy.microphoneDenied
        : copy.couldNotHear);
    };
    recognition.onend = () => {
      setStatus((current) => current === 'listening' ? 'idle' : current);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (recognitionError) {
      setStatus('idle');
      setError(copy.cannotStart);
    }
  };

  const statusLabel = copy.status[status];

  return (
    <>
      {isOpen && (
        <section
          aria-label="Ask ParkAI"
          className="fixed bottom-24 right-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-blue-100 bg-white shadow-2xl md:bottom-20"
        >
          <div className="flex items-center justify-between bg-blue-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              <div>
                <h2 className="text-sm font-bold">Ask ParkAI</h2>
                <p className="text-xs text-blue-100">{statusLabel}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Assistant language"
                value={language}
                onChange={(event) => {
                  const selectedLanguage = event.target.value;
                  const selectedCopy = getVoiceAssistantCopy(selectedLanguage);
                  setLanguage(selectedLanguage);
                  setError('');
                  setStatus('idle');
                  window.speechSynthesis?.cancel();
                  setMessages((items) => [...items, {
                    role: 'assistant',
                    text: selectedCopy.languageChanged,
                  }]);
                  speak(selectedCopy.languageChanged, selectedLanguage);
                }}
                className="max-w-24 rounded-lg border border-blue-400 bg-blue-500 px-2 py-1 text-xs font-semibold text-white"
              >
                {SUPPORTED_VOICE_LANGUAGES.map((item) => (
                  <option key={item.code} value={item.code} className="text-slate-900">
                    {item.label}
                  </option>
                ))}
              </select>
              <button type="button" aria-label="Close assistant" onClick={() => setIsOpen(false)} className="rounded-full p-1 hover:bg-blue-500">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <p className="px-4 pt-3 text-xs text-slate-500">{copy.example}</p>
          <div ref={messageListRef} className="max-h-72 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${message.role === 'user' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-800'}`}>
                  {message.text}
                </p>
              </div>
            ))}
            {status === 'processing' && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> {copy.checking}
              </div>
            )}
          </div>

          {error && <p role="alert" className="px-4 pb-2 text-xs text-rose-700">{error}</p>}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              executeCommand(input);
            }}
            className="flex items-center gap-2 border-t border-slate-100 p-3"
          >
            <button type="button" onClick={handleListen} aria-label="Speak a command" disabled={status === 'processing' || status === 'listening'} className="rounded-xl bg-blue-50 p-2.5 text-blue-700 disabled:opacity-50">
              <Mic className="h-4 w-4" />
            </button>
            <input
              aria-label="Type a command"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={copy.placeholder}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500"
            />
            <button type="submit" aria-label="Send command" disabled={!input.trim() || status === 'processing'} className="rounded-xl bg-blue-600 p-2.5 text-white disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
          <p className="flex items-center gap-1 px-4 pb-3 text-[11px] text-slate-500">
            <Volume2 className="h-3 w-3" /> {copy.voiceNote}
          </p>
        </section>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close Ask ParkAI' : 'Open Ask ParkAI'}
        className="fixed bottom-20 right-4 z-[60] flex h-14 items-center gap-2 rounded-full bg-blue-600 px-5 text-sm font-bold text-white shadow-xl transition hover:bg-blue-700 md:bottom-6"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Ask ParkAI</span>
      </button>
    </>
  );
}
