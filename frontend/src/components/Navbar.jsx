import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sparkles, LayoutDashboard, PenTool, Calendar, BarChart3, Palette, Users, Settings, LogOut, ChevronDown, User } from 'lucide-react';
import { clearUser, getUser } from '@/lib/utils';
import { toast } from 'sonner';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getUser();
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const dropdownRef = useRef(null);

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { path: '/composer', label: 'Composer', icon: <PenTool className="w-4 h-4" /> },
    { path: '/calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" /> },
    { path: '/analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { path: '/brandkit', label: 'Brand Kit', icon: <Palette className="w-4 h-4" /> },
    { path: '/team', label: 'Team', icon: <Users className="w-4 h-4" /> },
    { path: '/settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearUser();
    toast.success('Logged out successfully');
    navigate('/');
  };

  const handleLogoClick = () => {
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="text-2xl font-heading font-bold bg-clip-text text-transparent bg-gradient-to-r from-[#6365F1] to-[#8B5CF6]">
                CreatorzAi
              </span>
            </div>

            <div className="hidden md:flex items-center space-x-1">
              {navItems.slice(0, 4).map((item) => (
                <Button
                  key={item.path}
                  data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}-btn`}
                  variant={location.pathname === item.path ? 'default' : 'ghost'}
                  onClick={() => navigate(item.path)}
                  className={`flex items-center space-x-2 ${location.pathname === item.path ? 'bg-[#6365F1] text-white' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2 px-4 py-2 rounded-lg bg-gray-100">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center text-white text-sm font-medium">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-medium">{user?.name}</span>
            </div>
            <Button 
              data-testid="logout-btn"
              variant="ghost" 
              size="icon"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
