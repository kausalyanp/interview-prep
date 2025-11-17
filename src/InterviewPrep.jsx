import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Clock, CheckCircle, Target, TrendingUp, RefreshCw, Play, Home, BookOpen, Timer, Settings, Moon, Sun, Flame } from 'lucide-react';

// Completely isolated textarea component
const AnswerTextarea = React.memo(({ initialValue, disabled, textareaRef }) => {
  return (
    <textarea
      ref={textareaRef}
      defaultValue={initialValue}
      placeholder="Type your answer here..."
      className="answer-textarea"
      disabled={disabled}
    />
  );
});

const QuestionHeader = React.memo(({ selectedRole, currentQuestionIndex, questionsLength, onRefresh, loading }) => (
  <div className="flex justify-between items-center">
    <div>
      <h2 className="text-2xl font-bold">{selectedRole}</h2>
      <p className="text-muted">
        Question {currentQuestionIndex + 1} of {questionsLength}
      </p>
    </div>
    <button
      onClick={onRefresh}
      className="btn-secondary flex items-center gap-2"
      disabled={loading}
    >
      <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
      Refresh
    </button>
  </div>
));

// Separate Timer Component with its own state management
const MockTimer = ({ onTimeUp, initialTime }) => {
  const [timeLeft, setTimeLeft] = useState(initialTime);

  useEffect(() => {
    setTimeLeft(initialTime);
  }, [initialTime]);

  useEffect(() => {
    if (timeLeft <= 0) {
      onTimeUp();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, onTimeUp]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="timer-container">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-6 h-6 timer-icon" />
          <span className="timer-text">{formatTime(timeLeft)}</span>
        </div>
        <div className="timer-message">
          {timeLeft < 30 ? 'Hurry up!' : 'Take your time'}
        </div>
      </div>
    </div>
  );
};

const TimerDisplay = React.memo(({ timeLeft, formatTime }) => (
  <div className="timer-container">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Clock className="w-6 h-6 timer-icon" />
        <span className="timer-text">{formatTime(timeLeft)}</span>
      </div>
      <div className="timer-message">
        {timeLeft < 30 ? 'Hurry up!' : 'Take your time'}
      </div>
    </div>
  </div>
), (prevProps, nextProps) => {
  // Only re-render if timeLeft changes significantly (reduces re-renders)
  return prevProps.timeLeft === nextProps.timeLeft;
});

const InterviewPrepApp = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedRole, setSelectedRole] = useState('');
  const [questions, setQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [currentConfidence, setCurrentConfidence] = useState(3);
  const [mockMode, setMockMode] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [sessionActive, setSessionActive] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [questionsPerSession, setQuestionsPerSession] = useState(10);
  const [loading, setLoading] = useState(false);
  const [answerKey, setAnswerKey] = useState(0);
  const textareaRef = useRef(null);
  
  // Statistics state
  const [savedAnswers, setSavedAnswers] = useState([]);
  const [statistics, setStatistics] = useState({
    questionsAttempted: 0,
    rolesPracticed: [],
    lastPracticeDate: null,
    streak: 0,
    confidenceHistory: []
  });

  const roles = [
    'Frontend Developer',
    'Backend Developer',
    'Full Stack Developer',
    'Data Scientist',
    'Data Analyst',
    'Product Manager',
    'UX Designer',
    'DevOps Engineer',
    'Mobile Developer',
    'QA Engineer'
  ];

  // Load saved data on mount
  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem('interviewPrepData') || '{}');
    if (saved.answers) setSavedAnswers(saved.answers);
    if (saved.statistics) setStatistics(saved.statistics);
  }, []);

  // Save data whenever it changes
  useEffect(() => {
    const dataToSave = {
      answers: savedAnswers,
      statistics: statistics
    };
    localStorage.setItem('interviewPrepData', JSON.stringify(dataToSave));
  }, [savedAnswers, statistics]);

  // Update streak
  const updateStreak = useCallback(() => {
    const today = new Date().toDateString();
    const lastDate = statistics.lastPracticeDate;
    
    if (lastDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toDateString();
      
      let newStreak = 1;
      if (lastDate === yesterdayStr) {
        newStreak = statistics.streak + 1;
      }
      
      setStatistics(prev => ({
        ...prev,
        lastPracticeDate: today,
        streak: newStreak
      }));
    }
  }, [statistics]);

  const saveAnswer = useCallback((question, answer, confidence, role, mode) => {
    const answerData = {
      id: Date.now(),
      question,
      answer,
      confidence,
      role,
      mode,
      timestamp: new Date().toISOString()
    };
    
    setSavedAnswers(prev => [...prev, answerData]);
    
    // Update statistics
    setStatistics(prev => {
      const newRoles = prev.rolesPracticed.includes(role) 
        ? prev.rolesPracticed 
        : [...prev.rolesPracticed, role];
      
      return {
        ...prev,
        questionsAttempted: prev.questionsAttempted + 1,
        rolesPracticed: newRoles,
        confidenceHistory: [...prev.confidenceHistory, {
          day: new Date().toLocaleDateString('en-US', { weekday: 'short' }),
          confidence: confidence
        }].slice(-7) // Keep only last 7 days
      };
    });
    
    updateStreak();
  }, [updateStreak]);

  const handleAnswerChange = useCallback((value) => {
    // This is no longer used - we'll get value from textarea ref
  }, []);

  const handleTimeUp = useCallback(() => {
    // Save answer when timer runs out
    const answerValue = textareaRef.current ? textareaRef.current.value : '';
    if (answerValue.trim()) {
      saveAnswer(
        questions[currentQuestionIndex],
        answerValue,
        currentConfidence,
        selectedRole,
        'Mock Interview'
      );
    }
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentConfidence(3);
      setAnswerKey(prev => prev + 1);
      setTimerKey(prev => prev + 1);
    } else {
      setSessionActive(false);
      setCurrentPage('home');
    }
  }, [currentQuestionIndex, questions, currentConfidence, selectedRole, saveAnswer]);

  const handleNextQuestion = useCallback(() => {
    // Get the answer from textarea when Next is clicked
    const answerValue = textareaRef.current ? textareaRef.current.value : '';
    if (answerValue.trim()) {
      saveAnswer(
        questions[currentQuestionIndex],
        answerValue,
        currentConfidence,
        selectedRole,
        mockMode ? 'Mock Interview' : 'Practice'
      );
    }
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentConfidence(3);
      setAnswerKey(prev => prev + 1);
      setTimerKey(prev => prev + 1);
    } else {
      setSessionActive(false);
      setCurrentPage('home');
    }
  }, [currentQuestionIndex, questions, currentConfidence, selectedRole, mockMode, saveAnswer]);

  // Timer effect removed - now handled in MockTimer component

  const generateQuestions = async (role) => {
    setLoading(true);
    setQuestions([]); // Clear questions first
    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          messages: [{
            role: 'user',
            content: `Generate ${questionsPerSession} interview questions for a ${role}. Include a mix of technical and behavioral questions. Return ONLY a JSON array of strings, no markdown, no preamble. Example format: ["Question 1?", "Question 2?"]`
          }]
        })
      });

      const data = await response.json();
      
      if (data.content && data.content[0] && data.content[0].text) {
        const content = data.content[0].text.trim();
        const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
        const parsedQuestions = JSON.parse(cleanContent);
        
        setQuestions(parsedQuestions);
        setCurrentQuestionIndex(0);
        setCurrentAnswer('');
        setCurrentConfidence(3);
      } else {
        throw new Error('Invalid API response');
      }
    } catch (error) {
      console.error('Error generating questions:', error);
      // Fallback questions - different each time
      const technicalQuestions = [
        `Describe your experience with ${role} technologies and tools.`,
        `What's the most complex project you've worked on as a ${role}?`,
        `How do you approach debugging and troubleshooting in your role?`,
        `What best practices do you follow as a ${role}?`,
        `Explain a technical challenge you faced and how you solved it.`,
        `What new technologies are you learning or want to learn?`,
        `How do you ensure code quality and maintainability?`,
        `Describe your development workflow and tools you use daily.`,
        `How do you stay current with industry trends and technologies?`,
        `What's your approach to testing and quality assurance?`
      ];
      
      const behavioralQuestions = [
        `Tell me about a time you worked in a team.`,
        `How do you handle tight deadlines and pressure?`,
        `Describe a situation where you had to learn something new quickly.`,
        `What are your strengths and weaknesses?`,
        `Where do you see yourself in 5 years?`,
        `Tell me about a conflict you had with a colleague and how you resolved it.`,
        `How do you prioritize multiple tasks?`,
        `Describe a time you failed and what you learned from it.`,
        `What motivates you in your work?`,
        `Why should we hire you for this ${role} position?`
      ];
      
      const allQuestions = [...technicalQuestions, ...behavioralQuestions];
      const shuffled = allQuestions.sort(() => Math.random() - 0.5);
      const selectedQuestions = shuffled.slice(0, questionsPerSession);
      
      setQuestions(selectedQuestions);
      setCurrentQuestionIndex(0);
      setCurrentAnswer('');
      setCurrentConfidence(3);
    }
    setLoading(false);
  };

  const startPractice = (role) => {
    setSelectedRole(role);
    setCurrentPage('practice');
    setMockMode(false);
    generateQuestions(role);
  };

  const startMockInterview = (role) => {
    setSelectedRole(role);
    setCurrentPage('mock');
    setMockMode(true);
    setSessionActive(true);
    setTimerKey(0);
    generateQuestions(role);
  };

  const formatTime = useCallback((seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  const HomePage = () => (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="text-center space-y-4 py-12">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          Master Your Interview
        </h1>
        <p className="text-xl text-muted">
          AI-powered interview preparation platform
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-card p-8 space-y-4 hover-lift">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-semibold">Practice Mode</h3>
          <p className="text-muted">
            Take your time to craft perfect answers and build confidence
          </p>
          <button
            onClick={() => setCurrentPage('selectRole')}
            className="btn-primary w-full"
          >
            Start Practice
          </button>
        </div>

        <div className="glass-card p-8 space-y-4 hover-lift">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
            <Timer className="w-6 h-6 text-white" />
          </div>
          <h3 className="text-2xl font-semibold">Mock Interview</h3>
          <p className="text-muted">
            Timed questions that simulate real interview pressure
          </p>
          <button
            onClick={() => {
              setCurrentPage('selectRole');
              setMockMode(true);
            }}
            className="btn-secondary w-full"
          >
            Start Mock Interview
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mt-8">
        <div className="glass-card p-6 text-center">
          <Target className="w-8 h-8 mx-auto mb-2 text-blue-600" />
          <div className="text-3xl font-bold text-blue-600">
            {statistics.questionsAttempted}
          </div>
          <div className="text-sm text-muted">Questions Attempted</div>
        </div>
        <div className="glass-card p-6 text-center">
          <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-600" />
          <div className="text-3xl font-bold text-green-600">
            {statistics.rolesPracticed.length}
          </div>
          <div className="text-sm text-muted">Roles Practiced</div>
        </div>
        <div className="glass-card p-6 text-center">
          <Flame className="w-8 h-8 mx-auto mb-2 text-orange-600" />
          <div className="text-3xl font-bold text-orange-600">
            {statistics.streak}
          </div>
          <div className="text-sm text-muted">Day Streak</div>
        </div>
      </div>
    </div>
  );

  const RoleSelection = () => (
    <div className="max-w-4xl mx-auto space-y-6">
      <h2 className="text-3xl font-bold text-center mb-8">Select Your Role</h2>
      <div className="grid md:grid-cols-2 gap-4">
        {roles.map(role => (
          <button
            key={role}
            onClick={() => mockMode ? startMockInterview(role) : startPractice(role)}
            className="glass-card p-6 text-left hover-lift transition-all"
          >
            <h3 className="text-xl font-semibold mb-2">{role}</h3>
            <p className="text-sm text-muted">
              {mockMode ? 'Start timed mock interview' : 'Practice at your own pace'}
            </p>
          </button>
        ))}
      </div>
    </div>
  );

  const PracticePage = React.memo(() => {
    const [wordCount, setWordCount] = useState(0);

    const handleTextareaInput = () => {
      if (textareaRef.current) {
        const text = textareaRef.current.value;
        setWordCount(text.split(' ').filter(w => w).length);
      }
    };

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <QuestionHeader 
          selectedRole={selectedRole}
          currentQuestionIndex={currentQuestionIndex}
          questionsLength={questions.length}
          onRefresh={() => generateQuestions(selectedRole)}
          loading={loading}
        />

        {mockMode && <MockTimer key={timerKey} onTimeUp={handleTimeUp} initialTime={120} />}

        <div className="glass-card p-8 space-y-6">
          <div className="text-xl font-medium leading-relaxed">
            {loading ? 'Generating questions...' : questions[currentQuestionIndex]}
          </div>

          <textarea
            ref={textareaRef}
            key={answerKey}
            defaultValue=""
            placeholder="Type your answer here..."
            className="answer-textarea"
            disabled={loading}
            onInput={handleTextareaInput}
          />

          <div className="flex justify-between items-center">
            <div className="text-sm text-muted">
              {wordCount} words
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-sm font-medium">Confidence Level</label>
            <input
              type="range"
              min="1"
              max="5"
              value={currentConfidence}
              onChange={(e) => setCurrentConfidence(Number(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted">
              <span>Low</span>
              <span>Medium</span>
              <span>High</span>
            </div>
          </div>

          <button
            onClick={handleNextQuestion}
            className="btn-primary w-full flex items-center justify-center gap-2"
            disabled={loading}
          >
            {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish Session'}
            <Play className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  });

  const DashboardPage = () => {
    return (
      <div className="max-w-6xl mx-auto space-y-8">
        <h2 className="text-3xl font-bold">Your Progress</h2>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-xl flex items-center justify-center">
                <Target className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <div className="text-3xl font-bold">{statistics.questionsAttempted}</div>
                <div className="text-sm text-muted">Questions</div>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="text-3xl font-bold">{statistics.rolesPracticed.length}</div>
                <div className="text-sm text-muted">Roles</div>
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-xl flex items-center justify-center">
                <Flame className="w-6 h-6 text-orange-600" />
              </div>
              <div>
                <div className="text-3xl font-bold">{statistics.streak}</div>
                <div className="text-sm text-muted">Day Streak</div>
              </div>
            </div>
          </div>
        </div>

        {statistics.confidenceHistory.length > 0 && (
          <div className="glass-card p-6">
            <h3 className="text-xl font-semibold mb-4">Confidence Trend (Last 7 Days)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={statistics.confidenceHistory}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis domain={[0, 5]} />
                <Tooltip />
                <Line type="monotone" dataKey="confidence" stroke="#3b82f6" strokeWidth={3} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        <div className="glass-card p-6">
          <h3 className="text-xl font-semibold mb-4">Roles Practiced</h3>
          {statistics.rolesPracticed.length > 0 ? (
            <div className="space-y-2">
              {statistics.rolesPracticed.map(role => (
                <div key={role} className="role-practiced-item">
                  <span>{role}</span>
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">No roles practiced yet. Start a session to see your progress!</p>
          )}
        </div>

        <div className="glass-card p-6">
          <h3 className="text-xl font-semibold mb-4">Recent Answers</h3>
          {savedAnswers.length > 0 ? (
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {savedAnswers.slice().reverse().slice(0, 10).map(item => (
                <div key={item.id} className="border-l-4 border-blue-500 pl-4 py-2">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <span className="text-sm font-semibold text-blue-600">{item.role}</span>
                      <span className="text-xs text-muted ml-2">• {item.mode}</span>
                    </div>
                    <span className="text-xs text-muted">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium mb-2">{item.question}</p>
                  <p className="text-sm text-muted bg-gray-50 dark:bg-gray-800 p-3 rounded">
                    {item.answer.length > 150 ? item.answer.substring(0, 150) + '...' : item.answer}
                  </p>
                  <div className="text-xs text-muted mt-2">
                    Confidence: {item.confidence}/5
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">No answers saved yet. Complete a session to see your answers here!</p>
          )}
        </div>
      </div>
    );
  };

  const SettingsPage = () => (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-3xl font-bold">Settings</h2>

      <div className="glass-card p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold">Dark Mode</h3>
            <p className="text-sm text-muted">Toggle dark/light theme</p>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="w-14 h-8 bg-gray-300 dark:bg-gray-600 rounded-full relative transition-colors"
          >
            <div className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full shadow transition-transform ${darkMode ? 'translate-x-6' : ''} flex items-center justify-center`}>
              {darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </div>
          </button>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">Questions Per Session</h3>
          <select
            value={questionsPerSession}
            onChange={(e) => setQuestionsPerSession(Number(e.target.value))}
            className="settings-select"
          >
            <option value={5}>5 Questions</option>
            <option value={10}>10 Questions</option>
            <option value={15}>15 Questions</option>
            <option value={20}>20 Questions</option>
          </select>
        </div>

        <button className="btn-secondary w-full">
          Clear All Data
        </button>
        
        <button 
          onClick={() => {
            if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
              localStorage.removeItem('interviewPrepData');
              setSavedAnswers([]);
              setStatistics({
                questionsAttempted: 0,
                rolesPracticed: [],
                lastPracticeDate: null,
                streak: 0,
                confidenceHistory: []
              });
            }
          }}
          className="btn-secondary w-full text-red-600 border-red-600"
        >
          Clear All Data (Permanent)
        </button>
      </div>
    </div>
  );

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="app-background">
        <div className="flex">
          <div className="w-64 min-h-screen glass-card rounded-none sticky top-0">
            <div className="p-6">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                InterviewPrep
              </h1>
            </div>
            
            <nav className="space-y-2 px-4">
              <button
                onClick={() => setCurrentPage('home')}
                className={`nav-item ${currentPage === 'home' ? 'active' : ''}`}
              >
                <Home className="w-5 h-5" />
                Home
              </button>
              <button
                onClick={() => setCurrentPage('dashboard')}
                className={`nav-item ${currentPage === 'dashboard' ? 'active' : ''}`}
              >
                <TrendingUp className="w-5 h-5" />
                Dashboard
              </button>
              <button
                onClick={() => setCurrentPage('settings')}
                className={`nav-item ${currentPage === 'settings' ? 'active' : ''}`}
              >
                <Settings className="w-5 h-5" />
                Settings
              </button>
            </nav>
          </div>

          <div className="flex-1 p-8">
            {currentPage === 'home' && <HomePage />}
            {currentPage === 'selectRole' && <RoleSelection />}
            {(currentPage === 'practice' || currentPage === 'mock') && questions.length > 0 && <PracticePage />}
            {currentPage === 'dashboard' && <DashboardPage />}
            {currentPage === 'settings' && <SettingsPage />}
          </div>
        </div>

        <style>{`
          .timer-container {
            background: linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%);
            padding: 1.5rem;
            border-radius: 1rem;
            margin-bottom: 1.5rem;
          }

          .timer-icon {
            color: #ffffff;
          }

          .timer-text {
            font-size: 1.875rem;
            font-weight: bold;
            color: #1f2937;
            font-family: 'Courier New', monospace;
            min-width: 80px;
            display: inline-block;
          }

          .dark .timer-text {
            color: #ffffff;
          }

          .timer-message {
            font-size: 0.875rem;
            color: #ffffff;
          }

          .app-background {
            min-height: 100vh;
            background: linear-gradient(135deg, #eff6ff 0%, #f3e8ff 50%, #fce7f3 100%);
            transition: background 0.3s ease;
          }

          .dark .app-background {
            background: linear-gradient(135deg, #111827 0%, #1f2937 50%, #111827 100%);
          }

          body, .light-mode {
            color: #1f2937;
          }

          .dark {
            color: #f3f4f6;
          }

          .glass-card {
            background: rgba(255, 255, 255, 0.7);
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.3);
            box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.15);
            color: #1f2937;
          }

          .dark .glass-card {
            background: rgba(17, 24, 39, 0.7);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #f3f4f6;
          }

          h1, h2, h3, h4, h5, h6 {
            color: #111827;
          }

          .dark h1, .dark h2, .dark h3, .dark h4, .dark h5, .dark h6 {
            color: #f9fafb;
          }

          p {
            color: #4b5563;
          }

          .dark p {
            color: #d1d5db;
          }

          .text-muted {
            color: #6b7280;
          }

          .dark .text-muted {
            color: #9ca3af;
          }

          input, textarea, select {
            color: #1f2937;
            background-color: #ffffff;
            border: 2px solid #e5e7eb;
          }

          .dark input, .dark textarea, .dark select {
            color: #f3f4f6;
            background-color: #1f2937;
            border-color: #374151;
          }

          .answer-textarea {
            width: 100%;
            height: 16rem;
            padding: 1rem;
            border-radius: 0.75rem;
            border: 2px solid #e5e7eb;
            background-color: #ffffff;
            color: #1f2937;
            resize: none;
            transition: border-color 0.3s, box-shadow 0.3s;
            direction: ltr;
            unicode-bidi: normal;
          }

          .answer-textarea:focus {
            outline: none;
            border-color: #3b82f6;
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
          }

          .dark .answer-textarea {
            background-color: #1f2937;
            color: #f3f4f6;
            border-color: #374151;
          }

          .dark .answer-textarea:focus {
            border-color: #60a5fa;
            box-shadow: 0 0 0 3px rgba(96, 165, 250, 0.1);
          }

          .settings-select {
            width: 100%;
            padding: 0.75rem;
            border-radius: 0.5rem;
            border: 2px solid #e5e7eb;
            background-color: #ffffff;
            color: #1f2937;
            cursor: pointer;
          }

          .dark .settings-select {
            background-color: #1f2937;
            color: #f3f4f6;
            border-color: #374151;
          }

          .role-practiced-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0.75rem;
            background-color: #f9fafb;
            border-radius: 0.5rem;
          }

          .dark .role-practiced-item {
            background-color: #1f2937;
          }

          select option {
            background-color: #ffffff;
            color: #1f2937;
          }

          .dark select option {
            background-color: #1f2937;
            color: #f3f4f6;
          }

          ::placeholder {
            color: #9ca3af;
          }

          .dark ::placeholder {
            color: #6b7280;
          }

          .btn-primary {
            background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
            color: white;
            padding: 12px 24px;
            border-radius: 12px;
            font-weight: 600;
            transition: all 0.3s;
            border: none;
            cursor: pointer;
          }

          .btn-primary:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 12px 24px rgba(59, 130, 246, 0.3);
          }

          .btn-primary:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          .btn-secondary {
            background: white;
            color: #3b82f6;
            padding: 12px 24px;
            border-radius: 12px;
            font-weight: 600;
            transition: all 0.3s;
            border: 2px solid #3b82f6;
            cursor: pointer;
          }

          .dark .btn-secondary {
            background: rgba(17, 24, 39, 0.9);
            color: #60a5fa;
            border-color: #60a5fa;
          }

          .btn-secondary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 16px rgba(59, 130, 246, 0.2);
          }

          .nav-item {
            width: 100%;
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            border-radius: 12px;
            transition: all 0.3s;
            background: transparent;
            border: none;
            color: #6b7280;
            font-weight: 500;
            cursor: pointer;
            text-align: left;
          }

          .dark .nav-item {
            color: #9ca3af;
          }

          .nav-item:hover {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
          }

          .nav-item.active {
            background: linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%);
            color: white;
          }

          .hover-lift {
            transition: transform 0.3s, box-shadow 0.3s;
          }

          .hover-lift:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 32px rgba(31, 38, 135, 0.2);
          }

          input[type="range"] {
            -webkit-appearance: none;
            appearance: none;
            height: 8px;
            border-radius: 4px;
            background: linear-gradient(to right, #3b82f6 0%, #8b5cf6 100%);
            outline: none;
          }

          input[type="range"]::-webkit-slider-thumb {
            -webkit-appearance: none;
            appearance: none;
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: white;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
          }

          input[type="range"]::-moz-range-thumb {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: white;
            cursor: pointer;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
            border: none;
          }
        `}</style>
      </div>
    </div>
  );
};

export default InterviewPrepApp;