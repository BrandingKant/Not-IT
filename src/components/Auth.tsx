import { useState, useEffect, FormEvent } from 'react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPhoneNumber, 
  RecaptchaVerifier,
  signInAnonymously,
  updateProfile
} from 'firebase/auth';
import { auth } from '../firebase';
import { Key, Mail, Phone, ShieldAlert, ArrowRight, CheckCircle, Sparkles, User, Info } from 'lucide-react';
import Branding from './Branding';

export default function Auth() {
  const [authMode, setAuthMode] = useState<'phone' | 'email' | 'demo'>('phone');
  
  // Email fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  
  // Phone fields
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [verificationId, setVerificationId] = useState<any>(null);
  const [phoneStep, setPhoneStep] = useState<'request' | 'verify'>('request');
  
  // Demo fields
  const [demoName, setDemoName] = useState('');

  // General fields
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  // Reset states on mode switch
  useEffect(() => {
    setError(null);
    setSuccess(null);
  }, [authMode, isRegister]);

  // Handle reCAPTCHA setup for Phone Auth
  const setupRecaptcha = () => {
    try {
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
      }
      
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible',
        callback: (response: any) => {
          // reCAPTCHA solved, direct sign in is handled inside handlePhoneSubmit
        },
        'expired-callback': () => {
          setError('reCAPTCHA expired. Please request OTP again.');
        }
      });
    } catch (err: any) {
      console.error('Error setting up recaptcha', err);
      setError('Failed to initialize security verification. Please try Email or Sandbox mode.');
    }
  };

  // 1. Phone Authentication OTP Request
  const handlePhoneSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    if (!phoneNumber.startsWith('+')) {
      setError('Phone number must include country code (e.g. +1234567890)');
      setLoading(false);
      return;
    }

    try {
      setupRecaptcha();
      const appVerifier = window.recaptchaVerifier;
      const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      
      window.confirmationResult = confirmationResult;
      setVerificationId(confirmationResult);
      setPhoneStep('verify');
      setSuccess('OTP code successfully sent to your device!');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to send OTP. Ensure your number is correct and includes country code.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Phone Authentication Code Verification
  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!window.confirmationResult) {
        throw new Error('No active verification session found. Request OTP again.');
      }
      const result = await window.confirmationResult.confirm(otpCode);
      setSuccess(`Signed in successfully as ${result.user.phoneNumber}`);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Invalid verification code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Email Authentication
  const handleEmailAuth = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(auth, email, password);
        setSuccess('Account created successfully!');
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        setSuccess('Logged in successfully!');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found') {
        setError('No account found with this email. Toggle "Create an account" below.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password. Please try again.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('This email is already in use. Try signing in instead.');
      } else {
        setError(err.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  // 4. Sandbox/Demo Login
  const handleDemoLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!demoName.trim()) {
      setError('Please enter a display name for identification in notes.');
      return;
    }
    setError(null);
    setLoading(true);

    try {
      const userCredential = await signInAnonymously(auth);
      await updateProfile(userCredential.user, {
        displayName: demoName.trim()
      });
      setSuccess('Logged in as Guest!');
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to sign in as guest.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-amber-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      
      {/* Subtle Light Cream & Orange Glow Backgrounds */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-100/40 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-amber-100/30 rounded-full blur-[120px] pointer-events-none z-0"></div>
      <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] bg-orange-50/50 rounded-full blur-[100px] pointer-events-none z-0"></div>

      <div className="w-full max-w-md space-y-6 relative z-10">
        
        {/* Top Header & Branding */}
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2.5 mb-2">
            <div className="w-9 h-9 bg-orange-500 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/20">
              <span className="font-extrabold text-white text-xl">N</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-amber-950">
              Not-IT <span className="text-[10px] uppercase tracking-[0.2em] text-orange-600 ml-1">Pro</span>
            </h1>
          </div>
          <p className="text-xs text-amber-800">
            Minimalist, real-time collaborative notepad for modern teams.
          </p>
        </div>

        {/* Outer Auth Card */}
        <div className="bg-white border border-orange-100 rounded-3xl p-6 shadow-sm relative overflow-hidden">
          {/* Decorative gradients */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-orange-50/50 rounded-full blur-2xl" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-amber-50/50 rounded-full blur-2xl" />

          {/* Tab Selector */}
          <div className="grid grid-cols-3 gap-1 bg-[#FAF7F2] p-1 rounded-xl border border-orange-100 text-xs font-semibold mb-6">
            <button
              onClick={() => setAuthMode('phone')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg transition-all cursor-pointer ${
                authMode === 'phone' 
                  ? 'bg-white text-orange-600 border border-orange-200/50 shadow-sm' 
                  : 'text-amber-800/80 hover:text-amber-950'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Mobile No</span>
            </button>
            <button
              onClick={() => setAuthMode('email')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg transition-all cursor-pointer ${
                authMode === 'email' 
                  ? 'bg-white text-orange-600 border border-orange-200/50 shadow-sm' 
                  : 'text-amber-800/80 hover:text-amber-950'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Option</span>
            </button>
            <button
              onClick={() => setAuthMode('demo')}
              className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg transition-all cursor-pointer ${
                authMode === 'demo' 
                  ? 'bg-white text-orange-600 border border-orange-200/50 shadow-sm' 
                  : 'text-amber-800/80 hover:text-amber-950'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Free Demo</span>
            </button>
          </div>

          {/* Feedback messages */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-red-200 bg-red-50 text-red-600 text-xs mb-4">
              <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600 text-xs mb-4">
              <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* --- MOBILE (PHONE) AUTHENTICATION FORM --- */}
          {authMode === 'phone' && (
            <div>
              {phoneStep === 'request' ? (
                <form onSubmit={handlePhoneSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-amber-900/80 font-mono">
                      Mobile Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-mono"
                      />
                    </div>
                    <p className="text-[10px] text-amber-800/60 font-mono">
                      Must include country code (e.g., +91 for India, +1 for US).
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-300 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <span>{loading ? 'Sending Request...' : 'Send OTP Code'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="mt-4 p-3 border border-orange-100 rounded-xl bg-[#FAF7F2] text-xs text-amber-800 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-bold text-orange-600">
                      <Info className="w-3.5 h-3.5" />
                      <span>Note for Live Sandbox:</span>
                    </div>
                    <p className="font-mono text-[10px] leading-relaxed">
                      Phone SMS Auth requires setting up domain authorized redirect lists & recaptchas. If you run into issues, use standard **Email Option** or **Free Demo** to test immediately!
                    </p>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-amber-900/80 font-mono">
                      Enter Verification Code (OTP)
                    </label>
                    <div className="relative">
                      <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
                      <input
                        type="text"
                        required
                        maxLength={6}
                        placeholder="123456"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all font-mono tracking-widest text-center text-lg"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm transition-all duration-300 shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <span>{loading ? 'Verifying...' : 'Verify & Continue'}</span>
                    <CheckCircle className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPhoneStep('request')}
                    className="w-full text-center text-xs text-amber-800/80 hover:text-amber-950 underline font-mono cursor-pointer"
                  >
                    Change Phone Number
                  </button>
                </form>
              )}
            </div>
          )}

          {/* --- EMAIL AUTHENTICATION FORM --- */}
          {authMode === 'email' && (
            <form onSubmit={handleEmailAuth} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-amber-900/80 font-mono">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-amber-900/80 font-mono">
                  Password
                </label>
                <div className="relative">
                  <Key className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-300 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span>{loading ? 'Authenticating...' : isRegister ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setIsRegister(!isRegister)}
                  className="text-xs text-amber-800 hover:text-amber-950 transition-all cursor-pointer"
                >
                  {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
                </button>
              </div>
            </form>
          )}

          {/* --- DEMO/SANDBOX ACCESS FORM --- */}
          {authMode === 'demo' && (
            <form onSubmit={handleDemoLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-amber-900/80 font-mono">
                  Your Name / Identity
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-amber-900/60" />
                  <input
                    type="text"
                    required
                    maxLength={20}
                    placeholder="e.g. Swamichavan, BrandingKant"
                    value={demoName}
                    onChange={(e) => setDemoName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-orange-200/60 bg-white text-amber-950 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm transition-all duration-300 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span>🚀 Instant Free Access</span>
              </button>

              <p className="text-[10px] text-amber-800/70 text-center font-mono leading-relaxed">
                Uses 100% free Firebase Anonymous accounts with real db backend. Perfect for sharing your URL with your team right now to test collaboration!
              </p>
            </form>
          )}

          {/* Invisible container for phone reCAPTCHA */}
          <div id="recaptcha-container" className="mt-4"></div>
        </div>

        {/* Branding Footer */}
        <Branding />
      </div>
    </div>
  );
}
