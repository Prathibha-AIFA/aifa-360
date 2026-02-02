import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, UserCircle, Settings, ShieldOff, Eye } from 'lucide-react';
import UserAvatar from '@/components/common/Avatar/UserAvatar';
import { useAuth } from '@/contexts/AuthContext';
import { myProfileApi } from '@/utils/myProfileApi';

const AppHeader = () => {
  const navigate = useNavigate();
  const {
    logout, currentUser,
    accessControlEnabled,
    setSimulatedPermissions, isSimulating,
  } = useAuth();
  const [profilePhoto, setProfilePhoto] = useState(null);

  useEffect(() => {
    myProfileApi.getProfile()
      .then(data => setProfilePhoto(data.photoPath || null))
      .catch(() => {});
  }, []);

  const [selectedLocation, setSelectedLocation] = useState('ALL');
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [notificationCount] = useState(3);

  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const locations = [
    'ALL',
    'TUR-01 TURKEY-ANKARA',
    'US-01 US-Frisco',
    'IND-01 IND-HYDERABAD',
    'BRAZ-01 BRAZIL-SAOPAULO'
  ];

  const notifications = [
    { id: 1, title: 'New user registered', message: 'John Doe has been added to the system', time: '5 min ago', unread: true },
    { id: 2, title: 'Role updated', message: 'Developer role permissions modified', time: '1 hour ago', unread: true },
    { id: 3, title: 'System maintenance', message: 'Scheduled maintenance at 2:00 AM', time: '3 hours ago', unread: false },
  ];

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div>
      {/* Simulation banner */}
      {isSimulating && (
        <div className="bg-amber-500 text-white text-xs text-center py-1 font-medium flex items-center justify-center gap-2">
          <Eye size={14} />
          <span>Role simulation is active</span>
          <button onClick={() => setSimulatedPermissions(null)} className="ml-2 underline hover:no-underline">Exit</button>
        </div>
      )}
      {/* Enforcement-off banner */}
      {!accessControlEnabled && !isSimulating && (
        <div className="bg-amber-600 text-white text-xs text-center py-1 font-medium flex items-center justify-center gap-2">
          <ShieldOff size={14} />
          <span>Permission enforcement is OFF — all screens are accessible only for testing</span>
        </div>
      )}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-700 dark:to-purple-700 border-b dark:border-gray-700 px-6 py-2.5">
      <div className="flex items-center justify-between">
        {/* Left side - Logo and title */}
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-8 h-8 bg-white dark:bg-gray-800 rounded-lg flex items-center justify-center shadow-lg">
            <span className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">A</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">AiFA Labs</h1>
            <p className="text-xs text-indigo-100">Enterprise Management System</p>
          </div>
        </div>

        {/* Right side - Location dropdown, notifications, profile */}
        <div className="flex items-center gap-3">
          {/* Location Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsLocationDropdownOpen(!isLocationDropdownOpen)}
              className="bg-white/10 hover:bg-white/20 dark:bg-white/5 dark:hover:bg-white/15 text-white px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors min-w-[280px] justify-between text-sm"
            >
              <span className="font-medium whitespace-nowrap">{selectedLocation}</span>
              <ChevronDown size={16} />
            </button>

            {isLocationDropdownOpen && (
              <div className="absolute right-0 mt-2 w-full bg-white dark:bg-gray-800 rounded-lg shadow-xl border dark:border-gray-700 py-1 z-50">
                {locations.map((location) => (
                  <button
                    key={location}
                    onClick={() => {
                      setSelectedLocation(location);
                      setIsLocationDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 hover:bg-indigo-50 dark:hover:bg-gray-700 transition-colors text-sm whitespace-nowrap ${
                      selectedLocation === location ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 font-medium' : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {location}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setIsNotificationOpen(!isNotificationOpen)}
              className="relative p-1.5 hover:bg-white/10 rounded-lg transition-colors"
            >
              <Bell size={20} className="text-white" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {notificationCount}
                </span>
              )}
            </button>

            {isNotificationOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border dark:border-gray-700 z-50 overflow-hidden">
                <div className="px-4 py-3 bg-indigo-50 dark:bg-indigo-900/30 border-b border-indigo-100 dark:border-gray-700">
                  <h3 className="font-semibold text-gray-900 dark:text-white">Notifications</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{notificationCount} unread</p>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`px-4 py-3 border-b dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer ${
                        notif.unread ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-sm text-gray-900 dark:text-white">{notif.title}</h4>
                            {notif.unread && (
                              <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{notif.message}</p>
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{notif.time}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="px-4 py-2 bg-gray-50 dark:bg-gray-700/50 border-t dark:border-gray-700 text-center">
                  <button className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="hover:opacity-80 transition-opacity"
            >
              <UserAvatar name={currentUser?.name || 'User'} size="md" photoPath={profilePhoto} />
            </button>

            {isProfileOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-xl border dark:border-gray-700 z-50 overflow-hidden">
                <div className="px-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={currentUser?.name || 'User'} size="sm" photoPath={profilePhoto} />
                    <div>
                      <p className="font-semibold text-sm">{currentUser?.name || 'User'}</p>
                      <p className="text-xs text-indigo-100">{currentUser?.email || ''}</p>
                    </div>
                  </div>
                </div>
                <div className="py-1">
                  <button onClick={() => { setIsProfileOpen(false); navigate('/my-profile'); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3">
                    <UserCircle size={16} />
                    My Profile
                  </button>
                  <button onClick={() => { setIsProfileOpen(false); navigate('/account-settings'); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-3">
                    <Settings size={16} />
                    Account Settings
                  </button>
                  <div className="border-t dark:border-gray-700 my-1"></div>
                  <button
                    onClick={() => { setIsProfileOpen(false); logout(); }}
                    className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center gap-3"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </div>
  );
};

export default AppHeader;
