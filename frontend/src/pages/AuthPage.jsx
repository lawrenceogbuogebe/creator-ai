import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Sparkles, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { authAPI, socialAPI } from '@/lib/api';
import { setUser, getUser } from '@/lib/utils';

const AuthPage = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
  });
  const navigate = useNavigate();

  // Check if already logged in
  useEffect(() => {
    const user = getUser();
    if (user) {
      navigate('/dashboard');
    }
  }, [navigate]);

  // Social media platforms for login
  const socialPlatforms = [
    {
      id: 'tiktok',
      name: 'TikTok',
      logo: 'https://sf-tb-sg.ibytedtos.com/obj/eden-sg/uhtyvueh7nulogpoguhm/tiktok-icon2.png',
      color: '#000000',
      lightBg: 'rgba(0, 0, 0, 0.03)'
    },
    {
      id: 'instagram',
      name: 'Instagram',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png',
      color: '#E4405F',
      lightBg: 'rgba(228, 64, 95, 0.05)'
    },
    {
      id: 'x',
      name: 'X',
      logo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE4LjI0NCAyLjI1SDIxLjU1MkwxNC4zMjUgMTAuNTFMMjIuODI3IDIxLjc1SDE2LjE3TDEwLjk1NiAxNC45MzNMNC45OSAyMS43NUgxLjY4TDkuNDEgMTIuOTE1TDEuMjU0IDIuMjVINy45OEwxMi43NTMgOC40ODE1TDE4LjI0NCAyLjI1Wk0xNy4wODMgMTkuNzdIMTkuMDE2TDcuMDg0IDQuMTI2SDUuMDUzTDE3LjA4MyAxOS43N1oiIGZpbGw9ImJsYWNrIi8+Cjwvc3ZnPg==',
      color: '#000000',
      lightBg: 'rgba(0, 0, 0, 0.03)'
    },
    {
      id: 'facebook',
      name: 'Facebook',
      logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Facebook_f_logo_%282019%29.svg',
      color: '#1877F2',
      lightBg: 'rgba(24, 119, 242, 0.05)'
    }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const response = await authAPI.login({
          email: formData.email,
          password: formData.password,
        });
        setUser(response.data.user);
        toast.success('Login successful!');
        navigate('/dashboard');
      } else {
        const response = await authAPI.signup(formData);
        setUser(response.data.user);
        toast.success('Account created successfully!');
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (platformId) => {
    setSocialLoading(platformId);
    
    try {
      // Get OAuth URL with content posting scopes
      const response = await socialAPI.getOAuthUrl(platformId, 'temp_user_id');
      const oauthUrl = response.data.oauth_url;
      
      // Open OAuth popup
      const popupWidth = 600;
      const popupHeight = 700;
      const left = window.screen.width / 2 - popupWidth / 2;
      const top = window.screen.height / 2 - popupHeight / 2;
      
      toast.info(`Opening ${platformId} authentication...`);
      
      const popup = window.open(
        oauthUrl,
        'social-auth-popup',
        `width=${popupWidth},height=${popupHeight},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes`
      );
      
      // Listen for OAuth completion
      const messageHandler = (event) => {
        if (event.data.type === 'oauth-auth-success' && event.data.platform === platformId) {
          // User authenticated via social platform
          setUser(event.data.user);
          toast.success(`Welcome! Logged in via ${platformId}!`);
          navigate('/dashboard');
          window.removeEventListener('message', messageHandler);
          setSocialLoading(null);
        } else if (event.data.type === 'oauth-error' && event.data.platform === platformId) {
          toast.error(`${platformId} login failed. Please try again.`);
          window.removeEventListener('message', messageHandler);
          setSocialLoading(null);
        }
      };
      
      window.addEventListener('message', messageHandler);
      
      // Check if popup was blocked
      if (!popup || popup.closed) {
        toast.error('Popup blocked! Please allow popups for this site and try again.');
        window.removeEventListener('message', messageHandler);
        setSocialLoading(null);
      }
      
    } catch (error) {
      console.error(`${platformId} login error:`, error);
      toast.error(`Failed to connect ${platformId}`);
      setSocialLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50 flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8 glass border-white/40 shadow-2xl">
        {/* Logo and Title */}
        <div className="flex items-center justify-center space-x-2 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center">
            <Sparkles className="w-7 h-7 text-white" />
          </div>
          <span className="text-3xl font-heading font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#6365F1] to-[#8B5CF6]">
            CreatorzAi
          </span>
        </div>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-heading font-bold mb-2">
            {isLogin ? 'Welcome Back' : 'Get Started'}
          </h2>
          <p className="text-gray-600 text-sm">
            {isLogin ? 'Sign in to continue creating' : 'Create your account and start posting'}
          </p>
        </div>

        {/* Social Media Login Section */}
        <div className="mb-6">
          <div className="relative mb-4">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-gray-500 font-medium">Sign In & Connect via Social Media</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {socialPlatforms.map((platform) => (
              <button
                key={platform.id}
                onClick={() => handleSocialLogin(platform.id)}
                disabled={socialLoading === platform.id}
                className={`
                  relative group overflow-hidden
                  p-5 rounded-2xl 
                  bg-gradient-to-br ${platform.bgGradient}
                  border border-white/20
                  shadow-xl hover:shadow-2xl
                  ${platform.hoverScale}
                  transition-all duration-300 ease-out
                  disabled:opacity-50 disabled:cursor-not-allowed
                  active:scale-95
                  backdrop-blur-sm
                `}
                style={{
                  boxShadow: socialLoading === platform.id 
                    ? '0 0 30px rgba(99, 102, 241, 0.5)' 
                    : '0 10px 40px rgba(0, 0, 0, 0.15)'
                }}
              >
                {/* Glossy overlay effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {/* Animated shine effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out" />
                
                {/* Content */}
                <div className="relative flex flex-col items-center space-y-3">
                  {socialLoading === platform.id ? (
                    <div className="relative">
                      <Loader2 className="w-10 h-10 text-white animate-spin" />
                      <div className="absolute inset-0 blur-xl bg-white/50 animate-pulse" />
                    </div>
                  ) : (
                    <div className="relative">
                      <span className="text-4xl drop-shadow-lg filter brightness-110">
                        {platform.icon}
                      </span>
                      {/* Glow effect */}
                      <div className="absolute inset-0 blur-lg bg-white/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>
                  )}
                  <span className="text-sm font-bold text-white text-center drop-shadow-md tracking-wide">
                    {socialLoading === platform.id ? 'Connecting...' : `Sign in with ${platform.name}`}
                  </span>
                </div>
                
                {/* Glass border effect */}
                <div className="absolute inset-0 rounded-2xl border-2 border-white/10 pointer-events-none" />
              </button>
            ))}
          </div>

          <p className="text-xs text-center text-gray-500 mt-3">
            Logging in automatically connects your account for posting
          </p>
        </div>

        {/* Divider */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">Or continue with email</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" data-testid="auth-form">
          {!isLogin && (
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                data-testid="name-input"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required={!isLogin}
                className="mt-1"
              />
            </div>
          )}

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              data-testid="email-input"
              type="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
              className="mt-1"
            />
          </div>

          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              data-testid="password-input"
              type="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              required
              className="mt-1"
            />
          </div>

          <Button
            data-testid="submit-auth-btn"
            type="submit"
            className="w-full bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] hover:opacity-90 text-white py-6 rounded-xl"
            disabled={loading}
          >
            {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <button
            data-testid="toggle-auth-mode-btn"
            onClick={() => setIsLogin(!isLogin)}
            className="text-sm text-[#6365F1] hover:underline"
          >
            {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
          </button>
        </div>
      </Card>
    </div>
  );
};

export default AuthPage;
