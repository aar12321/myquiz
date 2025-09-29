import { useEffect, useRef, useState } from 'react';

interface AntiCheatEvent {
  type: string;
  timestamp: number;
  data: any;
}

interface AntiCheatStats {
  events: AntiCheatEvent[];
  focusEvents: number;
  tabSwitches: number;
  copyPasteEvents: number;
  devToolsDetected: boolean;
  suspiciousPatterns: string[];
}

interface UseAntiCheatOptions {
  onSuspiciousActivity?: (activity: string) => void;
  enableDevToolsDetection?: boolean;
  enableTabSwitchDetection?: boolean;
  enableCopyPasteDetection?: boolean;
}

export function useAntiCheat(options: UseAntiCheatOptions = {}) {
  const [stats, setStats] = useState<AntiCheatStats>({
    events: [],
    focusEvents: 0,
    tabSwitches: 0,
    copyPasteEvents: 0,
    devToolsDetected: false,
    suspiciousPatterns: [],
  });

  const startTimeRef = useRef<number>(Date.now());
  const lastResponseTimeRef = useRef<number>(Date.now());
  const isActiveRef = useRef<boolean>(true);
  const devToolsCheckIntervalRef = useRef<NodeJS.Timeout>();
  const visibilityChangeCountRef = useRef<number>(0);

  const logEvent = (type: string, data: any = {}) => {
    const event: AntiCheatEvent = {
      type,
      timestamp: Date.now(),
      data,
    };

    setStats(prev => ({
      ...prev,
      events: [...prev.events, event],
    }));
  };

  const flagSuspiciousActivity = (activity: string) => {
    setStats(prev => ({
      ...prev,
      suspiciousPatterns: [...prev.suspiciousPatterns, activity],
    }));
    
    options.onSuspiciousActivity?.(activity);
    logEvent('suspicious_activity', { activity });
  };

  // Track visibility changes (tab switches)
  useEffect(() => {
    if (!options.enableTabSwitchDetection) return;

    const handleVisibilityChange = () => {
      const isVisible = !document.hidden;
      visibilityChangeCountRef.current++;
      
      logEvent('visibility_change', { 
        isVisible, 
        count: visibilityChangeCountRef.current,
        timeAway: isVisible ? Date.now() - lastResponseTimeRef.current : 0,
      });

      if (!isVisible) {
        setStats(prev => ({ ...prev, tabSwitches: prev.tabSwitches + 1 }));
        
        if (visibilityChangeCountRef.current > 3) {
          flagSuspiciousActivity(`Multiple tab switches detected: ${visibilityChangeCountRef.current}`);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [options.enableTabSwitchDetection]);

  // Track window focus/blur events
  useEffect(() => {
    const handleFocus = () => {
      isActiveRef.current = true;
      logEvent('window_focus');
    };

    const handleBlur = () => {
      isActiveRef.current = false;
      setStats(prev => ({ ...prev, focusEvents: prev.focusEvents + 1 }));
      logEvent('window_blur');
      
      if (stats.focusEvents > 5) {
        flagSuspiciousActivity(`Excessive window focus changes: ${stats.focusEvents}`);
      }
    };

    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [stats.focusEvents]);

  // Track copy/paste events
  useEffect(() => {
    if (!options.enableCopyPasteDetection) return;

    const handleCopy = (e: ClipboardEvent) => {
      setStats(prev => ({ ...prev, copyPasteEvents: prev.copyPasteEvents + 1 }));
      logEvent('copy_event', { 
        selection: window.getSelection()?.toString().substring(0, 50) + '...',
      });
      flagSuspiciousActivity('Copy operation detected during quiz');
    };

    const handlePaste = (e: ClipboardEvent) => {
      setStats(prev => ({ ...prev, copyPasteEvents: prev.copyPasteEvents + 1 }));
      logEvent('paste_event');
      flagSuspiciousActivity('Paste operation detected during quiz');
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      logEvent('context_menu_attempt');
      flagSuspiciousActivity('Right-click context menu attempted');
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);
    
    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [options.enableCopyPasteDetection]);

  // Developer tools detection
  useEffect(() => {
    if (!options.enableDevToolsDetection) return;

    const detectDevTools = () => {
      const widthThreshold = window.outerWidth - window.innerWidth > 160;
      const heightThreshold = window.outerHeight - window.innerHeight > 160;
      
      // Check for console.clear override
      const consoleWasCleared = !console.clear.toString().includes('[native code]');
      
      if (widthThreshold || heightThreshold || consoleWasCleared) {
        if (!stats.devToolsDetected) {
          setStats(prev => ({ ...prev, devToolsDetected: true }));
          flagSuspiciousActivity('Developer tools detected');
        }
      }
    };

    // Check immediately and then periodically
    detectDevTools();
    devToolsCheckIntervalRef.current = setInterval(detectDevTools, 1000);
    
    return () => {
      if (devToolsCheckIntervalRef.current) {
        clearInterval(devToolsCheckIntervalRef.current);
      }
    };
  }, [options.enableDevToolsDetection, stats.devToolsDetected]);

  // Track keyboard patterns for cheating detection
  useEffect(() => {
    let keySequence: string[] = [];
    const maxSequenceLength = 10;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Track key combination for potential shortcuts
      const key = e.key.toLowerCase();
      keySequence.push(key);
      
      if (keySequence.length > maxSequenceLength) {
        keySequence = keySequence.slice(-maxSequenceLength);
      }

      // Detect common cheat key combinations
      if (e.ctrlKey || e.metaKey) {
        const shortcuts = ['c', 'v', 'a', 't', 'shift+i', 'shift+j', 'f12'];
        if (shortcuts.includes(key)) {
          logEvent('suspicious_shortcut', { key, ctrlKey: e.ctrlKey, metaKey: e.metaKey });
          flagSuspiciousActivity(`Suspicious keyboard shortcut: Ctrl/Cmd+${key}`);
        }
      }

      // Detect F12 (dev tools)
      if (key === 'f12') {
        logEvent('f12_pressed');
        flagSuspiciousActivity('F12 key pressed (developer tools)');
      }

      // Detect rapid typing patterns
      lastResponseTimeRef.current = Date.now();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Function to get response time for a question
  const getResponseTime = (): number => {
    const now = Date.now();
    const responseTime = now - lastResponseTimeRef.current;
    lastResponseTimeRef.current = now;
    return responseTime;
  };

  // Function to start timing for a new question
  const startQuestionTimer = () => {
    lastResponseTimeRef.current = Date.now();
  };

  // Function to get session statistics
  const getSessionStats = () => {
    const sessionDuration = Date.now() - startTimeRef.current;
    return {
      ...stats,
      sessionDuration,
      averageEventInterval: stats.events.length > 1 
        ? sessionDuration / stats.events.length 
        : 0,
      isActive: isActiveRef.current,
    };
  };

  // Function to reset stats (useful for new quiz)
  const resetStats = () => {
    setStats({
      events: [],
      focusEvents: 0,
      tabSwitches: 0,
      copyPasteEvents: 0,
      devToolsDetected: false,
      suspiciousPatterns: [],
    });
    startTimeRef.current = Date.now();
    lastResponseTimeRef.current = Date.now();
    visibilityChangeCountRef.current = 0;
  };

  return {
    stats: getSessionStats(),
    getResponseTime,
    startQuestionTimer,
    resetStats,
    flagSuspiciousActivity,
    logEvent,
  };
}