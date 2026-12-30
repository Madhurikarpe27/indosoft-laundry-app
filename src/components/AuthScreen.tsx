import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, ShieldCheck, Store } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppBrandMark } from './StatusText';
import { PWAInstallButton } from './PWAControls';

type AuthMode = 'login' | 'register' | 'otp' | 'forgot';

const HERO_IMAGE = '/src/assets/images/laundry_shop_hero_1798554744392.jpg';

export const AuthScreen: React.FC = () => {
  const { login, registerShop, resetPasswordByMobile, language, setLanguage } = useApp();
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<'owner' | 'admin'>('owner');
  const [mobile, setMobile] = useState('9822011223');
  const [password, setPassword] = useState('1234');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  // Registration state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [pendingOtp, setPendingOtp] = useState('');
  const [otpTarget, setOtpTarget] = useState<'register' | 'forgot'>('register');

  // Forgot password state
  const [forgotMobile, setForgotMobile] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const mr = language === 'mr';

  const handleRoleSwitch = (nextRole: 'owner' | 'admin') => {
    setRole(nextRole);
    setError('');
    setInfo('');
    if (nextRole === 'admin') {
      setMobile('9999999999');
      setPassword('admin');
    } else {
      setMobile('9822011223');
      setPassword('1234');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(mobile, password, role);
    if (!res.ok) setError(res.error || (mr ? 'लॉगिन अयशस्वी.' : 'Login failed.'));
  };

  const handleRegisterStart = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!shopName.trim() || !ownerName.trim() || regMobile.replace(/\D/g, '').length !== 10 || regPassword.length < 4) {
      setError(
        mr
          ? 'कृपया दुकानाचे नाव, मालकाचे नाव, १० अंकी मोबाईल व किमान ४ अक्षरांचा पासवर्ड टाका.'
          : 'Please enter shop name, owner name, 10-digit mobile, and min 4-char password.'
      );
      return;
    }
    setOtpTarget('register');
    setPendingOtp('');
    setInfo(
      mr
        ? `डेमो OTP ${regMobile} वर पाठवला आहे. कृपया "1234" टाका.`
        : `Demo OTP sent to ${regMobile}. Please enter "1234".`
    );
    setMode('otp');
  };

  const handleForgotStart = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (forgotMobile.replace(/\D/g, '').length !== 10 || newPassword.length < 4) {
      setError(
        mr
          ? 'कृपया १० अंकी मोबाईल नंबर व नवीन पासवर्ड (किमान ४ अक्षरे) टाका.'
          : 'Please enter a 10-digit mobile number and new password (min 4 chars).'
      );
      return;
    }
    setOtpTarget('forgot');
    setPendingOtp('');
    setInfo(
      mr
        ? `डेमो OTP ${forgotMobile} वर पाठवला आहे. कृपया "1234" टाका.`
        : `Demo OTP sent to ${forgotMobile}. Please enter "1234".`
    );
    setMode('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (pendingOtp.trim() !== '1234') {
      setError(mr ? 'चुकीचा OTP. डेमोसाठी "1234" टाका.' : 'Invalid OTP. Use "1234" for demo.');
      return;
    }
    if (otpTarget === 'register') {
      const res = registerShop({
        shop_name: shopName,
        owner_name: ownerName,
        mobile: regMobile,
        password: regPassword,
        email: regEmail,
        address: regAddress,
      });
      if (!res.ok) {
        setError(res.error || 'Error');
        setMode('register');
      }
    } else {
      const res = resetPasswordByMobile(forgotMobile, newPassword);
      if (!res.ok) {
        setError(res.error || 'Error');
        setMode('forgot');
        return;
      }
      setMobile(forgotMobile);
      setPassword(newPassword);
      setRole('owner');
      setInfo(mr ? 'पासवर्ड यशस्वीरित्या बदलला! आता लॉगिन करा.' : 'Password reset! You can login now.');
      setMode('login');
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Hero Panel (Desktop) */}
      <div className="hidden lg:flex lg:col-span-6 relative bg-[#0B5D6B] text-white overflow-hidden">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Maharashtra neighborhood ironing and laundry shop"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#082f36]/90 via-[#082f36]/45 to-[#082f36]/30" />
        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-3">
            <AppBrandMark />
            <div>
              <div className="text-lg font-bold tracking-tight">Indosoft Laundry App</div>
              <div className="text-xs text-white/80">सोपं लॉन्ड्री · महाराष्ट्र</div>
            </div>
          </div>

          <div className="max-w-lg">
            <h1 className="text-3xl font-bold leading-snug tracking-tight">
              {mr
                ? 'तुमच्या इस्त्री व लॉन्ड्री दुकानाचा हिशोब आता एका टॅपवर.'
                : 'Effortless billing & pickup tracking for your laundry shop.'}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-white/85">
              {mr
                ? 'ग्राहक नोंद, झटपट बिल, अर्धवट किंवा पूर्ण पेमेंट, कपडे नेताना बाकी वसुली आणि दैनंदिन कमाईचे अचूक रिपोर्ट्स — अगदी साध्या मराठीत.'
                : 'Customer records, quick counter bills, partial or full payments, pickup balance collection, and daily sales reports built for everyday shopkeepers.'}
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/20 pt-6 text-sm">
              <div>
                <div className="font-semibold tabular-nums">१० सेकंद</div>
                <div className="text-xs text-white/75 mt-0.5">{mr ? 'झटपट बिल' : 'Fast Billing'}</div>
              </div>
              <div>
                <div className="font-semibold tabular-nums">₹० चूक</div>
                <div className="text-xs text-white/75 mt-0.5">{mr ? 'अचूक बाकी हिशोब' : 'Safe Balance Math'}</div>
              </div>
              <div>
                <div className="font-semibold">PWA</div>
                <div className="text-xs text-white/75 mt-0.5">{mr ? 'मोबाईल व लॅपटॉप' : 'Mobile & Laptop'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 lg:col-span-6 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 lg:hidden">
            <AppBrandMark size="sm" />
            <span className="font-bold text-[#0F1B2D] whitespace-nowrap">सोपं लॉन्ड्री</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <PWAInstallButton lang={language} compact />
            <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLanguage('mr')}
                className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'mr' ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-2.5 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0F1B2D] shadow-sm' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-md my-8">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
            {mode !== 'login' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526071] hover:text-[#0F1B2D] mb-4 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {mr ? 'लॉगिनकडे परत जा' : 'Back to Login'}
              </button>
            )}

            <h2 className="text-xl font-bold text-[#0F1B2D]">
              {mode === 'login' && (mr ? 'लॉगिन करा' : 'Sign in')}
              {mode === 'register' && (mr ? 'नवीन दुकान नोंदणी' : 'Register your shop')}
              {mode === 'otp' && (mr ? 'OTP पडताळणी' : 'Verify OTP')}
              {mode === 'forgot' && (mr ? 'पासवर्ड विसरलात?' : 'Reset Password')}
            </h2>
            <p className="mt-1 text-sm text-[#526071]">
              {mode === 'login' &&
                (mr
                  ? 'Indosoft Laundry App — सोपं लॉन्ड्री मध्ये आपले स्वागत आहे.'
                  : 'Welcome to Indosoft Laundry App.')}
              {mode === 'register' &&
                (mr
                  ? 'नोंदणी झाल्यावर ७ दिवसांचा मोफत ट्रायल सुरू होईल.'
                  : 'Start your 7-day free trial with a unique Shop ID.')}
              {mode === 'otp' &&
                (mr ? 'तुमच्या मोबाईलवर आलेला ४ अंकी OTP टाका.' : 'Enter the 4-digit OTP sent to your mobile.')}
              {mode === 'forgot' &&
                (mr
                  ? 'नोंदणीकृत मोबाईल नंबर व नवीन पासवर्ड सेट करा.'
                  : 'Enter your registered mobile number and new password.')}
            </p>

            {error && (
              <div className="mt-4 rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {info && (
              <div className="mt-4 rounded-lg bg-[#EAF4F5] border border-[#b9dfe3] px-3.5 py-2.5 text-xs font-medium text-[#0B5D6B] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{info}</span>
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                {/* Role selector for quick demo testing */}
                <div>
                  <label className="block text-xs font-medium text-[#526071] mb-1.5">
                    {mr ? 'भूमिका निवडा (डेमो)' : 'Select Role (Demo)'}
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('owner')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors min-h-[40px] cursor-pointer ${
                        role === 'owner'
                          ? 'bg-white text-[#0B5D6B] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      {mr ? 'दुकानदार' : 'Shop Owner'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRoleSwitch('admin')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors min-h-[40px] cursor-pointer ${
                        role === 'admin'
                          ? 'bg-white text-[#0B5D6B] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {mr ? 'Indosoft अॅडमिन' : 'Indosoft Admin'}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'मोबाईल नंबर' : 'Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="9822011223"
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20 min-h-[44px]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-[#0F1B2D]">
                      {mr ? 'पासवर्ड' : 'Password'}
                    </label>
                    {role === 'owner' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setInfo('');
                          setMode('forgot');
                        }}
                        className="text-xs font-medium text-[#0B5D6B] hover:underline cursor-pointer"
                      >
                        {mr ? 'पासवर्ड विसरलात?' : 'Forgot password?'}
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20 min-h-[44px]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-3 text-sm transition-colors min-h-[48px] cursor-pointer"
                >
                  {mr ? 'अ‍ॅपमध्ये प्रवेश करा' : 'Sign in'}
                </button>

                {role === 'owner' && (
                  <div className="pt-2 text-center border-t border-slate-100">
                    <p className="text-xs text-[#526071]">
                      {mr ? 'नवीन दुकान आहे का? ' : "New laundry shop? "}
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setInfo('');
                          setMode('register');
                        }}
                        className="font-semibold text-[#0B5D6B] hover:underline cursor-pointer"
                      >
                        {mr ? 'दुकान नोंदणी करा' : 'Register shop'}
                      </button>
                    </p>
                  </div>
                )}

                <div className="text-[11px] text-[#526071] bg-slate-50 rounded-lg px-3 py-2 tabular-nums leading-relaxed">
                  {role === 'owner' ? (
                    <>
                      {mr ? 'डेमो दुकान: ' : 'Demo Shop: '} <strong>9822011223</strong> / <strong>1234</strong>
                      <span className="mx-1.5">·</span>
                      {mr ? 'मुदत संपलेले खाते: ' : 'Expired: '} <strong>9890123456</strong> / <strong>1234</strong>
                    </>
                  ) : (
                    <>
                      {mr ? 'डेमो अॅडमिन: ' : 'Demo Admin: '} <strong>9999999999</strong> / <strong>admin</strong>
                    </>
                  )}
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegisterStart} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'दुकानाचे नाव *' : 'Shop Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder={mr ? 'उदा. साई इस्त्री व लॉन्ड्री' : 'e.g. Sai Ironing & Laundry'}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'मालकाचे नाव *' : 'Owner Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder={mr ? 'उदा. प्रकाश देशमुख' : 'e.g. Prakash Deshmukh'}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                      {mr ? 'मोबाईल नंबर *' : 'Mobile *'}
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      maxLength={10}
                      value={regMobile}
                      onChange={(e) => setRegMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="98XXXXXXXX"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                      {mr ? 'पासवर्ड *' : 'Password *'}
                    </label>
                    <input
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="••••"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'पत्ता (ऐच्छिक)' : 'Shop Address (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={regAddress}
                    onChange={(e) => setRegAddress(e.target.value)}
                    placeholder={mr ? 'बाजार पेठ, पुणे' : 'Market Road, Pune'}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'ईमेल (ऐच्छिक)' : 'Email (Optional)'}
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="shop@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-3 text-sm min-h-[48px] cursor-pointer"
                >
                  {mr ? 'OTP पाठवा व पुढे जा' : 'Send OTP & Continue'}
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgotStart} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'नोंदणीकृत मोबाईल नंबर' : 'Registered Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={forgotMobile}
                    onChange={(e) => setForgotMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="9822011223"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'नवीन पासवर्ड' : 'New Password'}
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-3 text-sm min-h-[48px] cursor-pointer"
                >
                  {mr ? 'OTP पाठवा' : 'Send Reset OTP'}
                </button>
              </form>
            )}

            {mode === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? '४ अंकी OTP टाका (डेमो: 1234)' : 'Enter 4-digit OTP (Demo: 1234)'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      required
                      value={pendingOtp}
                      onChange={(e) => setPendingOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="1234"
                      className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-3 text-lg font-bold tracking-[0.4em] tabular-nums min-h-[48px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-3 text-sm min-h-[48px] cursor-pointer"
                >
                  {mr ? 'OTP पडताळणी करा' : 'Verify & Continue'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="text-center text-xs text-[#526071]">
          © {new Date().getFullYear()} Indosoft Laundry App · {mr ? 'सोपं लॉन्ड्री' : 'Simple Laundry Billing'}
        </div>
      </div>
    </div>
  );
};
