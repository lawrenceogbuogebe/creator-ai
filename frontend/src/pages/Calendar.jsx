import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getUser } from '@/lib/utils';
import { postsAPI } from '@/lib/api';
import { Calendar as CalendarIcon, PenTool, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, isToday, addMonths, subMonths } from 'date-fns';

const Calendar = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false); // Changed to false for instant calendar display
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchPosts();
  }, [user, navigate]);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const response = await postsAPI.getCalendarPosts(user.id);
      setPosts(response.data.posts || []);
    } catch (error) {
      console.error('Failed to load posts:', error);
      setPosts([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  // Generate calendar days
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Get starting day of week (0 = Sunday)
  const startingDayOfWeek = monthStart.getDay();
  
  // Create empty slots for days before month starts
  const emptyDays = Array(startingDayOfWeek).fill(null);

  // Get posts for a specific date
  const getPostsForDate = (date) => {
    return posts.filter(post => {
      if (!post.scheduled_for) return false;
      const postDate = new Date(post.scheduled_for);
      return isSameDay(postDate, date);
    });
  };

  // Handle date click
  const handleDateClick = (date) => {
    setSelectedDate(date);
    const postsOnDate = getPostsForDate(date);
    if (postsOnDate.length > 0) {
      // Show posts scheduled for this date
      return;
    }
    // Navigate to composer with pre-selected date
    navigate(`/composer?date=${format(date, 'yyyy-MM-dd')}`);
  };

  // Navigate months
  const previousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => setCurrentMonth(new Date());

  if (!user) return null;

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-4xl font-heading font-bold mb-2">Content Calendar 📅</h1>
            <p className="text-gray-600">Click any date to schedule content</p>
          </div>
          <Button 
            onClick={() => navigate('/composer')} 
            className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
          >
            <PenTool className="w-4 h-4 mr-2" />
            New Post
          </Button>
        </div>

        <Card className="p-6 glass border-white/40">
          {/* Calendar Navigation */}
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="outline"
              size="sm"
              onClick={previousMonth}
              className="hover:bg-[#6365F1]/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            
            <div className="flex items-center gap-4">
              <h2 className="text-2xl font-bold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={goToToday}
                className="text-xs"
              >
                Today
              </Button>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={nextMonth}
              className="hover:bg-[#6365F1]/10"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-2">
            {/* Week day headers */}
            {weekDays.map(day => (
              <div key={day} className="text-center font-semibold text-sm text-gray-600 py-2">
                {day}
              </div>
            ))}
            
            {/* Empty cells before month starts */}
            {emptyDays.map((_, index) => (
              <div key={`empty-${index}`} className="aspect-square" />
            ))}
            
            {/* Calendar days */}
            {daysInMonth.map(date => {
              const postsOnDate = getPostsForDate(date);
              const hasPost = postsOnDate.length > 0;
              const isDateToday = isToday(date);
              const isSelected = selectedDate && isSameDay(date, selectedDate);
              
              return (
                <button
                  key={date.toString()}
                  onClick={() => handleDateClick(date)}
                  className={`
                    aspect-square p-2 rounded-xl transition-all duration-200
                    border-2 relative group
                    ${isDateToday 
                      ? 'border-[#6365F1] bg-[#6365F1]/10 font-bold' 
                      : 'border-gray-200 hover:border-[#6365F1]/50'
                    }
                    ${isSelected ? 'ring-2 ring-[#6365F1] ring-offset-2' : ''}
                    ${hasPost ? 'bg-green-50' : 'bg-white/60 hover:bg-white/80'}
                  `}
                >
                  {/* Date number */}
                  <div className="text-sm font-medium text-gray-800">
                    {format(date, 'd')}
                  </div>
                  
                  {/* Post indicators */}
                  {hasPost && (
                    <div className="mt-1 flex flex-wrap gap-0.5">
                      {postsOnDate.slice(0, 3).map((post, idx) => (
                        <div 
                          key={post.id}
                          className="w-1.5 h-1.5 rounded-full bg-[#6365F1]"
                        />
                      ))}
                      {postsOnDate.length > 3 && (
                        <span className="text-[10px] text-[#6365F1] font-bold">
                          +{postsOnDate.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                  
                  {/* Hover: Plus icon */}
                  <div className="absolute inset-0 flex items-center justify-center bg-[#6365F1]/90 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                    <Plus className="w-6 h-6 text-white" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Date Posts */}
          {selectedDate && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-bold mb-4">
                Posts on {format(selectedDate, 'MMMM d, yyyy')}
              </h3>
              
              {getPostsForDate(selectedDate).length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p className="mb-4">No posts scheduled for this date</p>
                  <Button
                    onClick={() => navigate(`/composer?date=${format(selectedDate, 'yyyy-MM-dd')}`)}
                    className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
                  >
                    Schedule Post
                  </Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getPostsForDate(selectedDate).map(post => (
                    <Card
                      key={post.id}
                      onClick={() => navigate(`/composer/${post.id}`)}
                      className="p-4 cursor-pointer hover:shadow-lg transition-shadow"
                    >
                      {post.media_url && (
                        <img 
                          src={post.media_url} 
                          alt="Post" 
                          className="w-full h-32 object-cover rounded-lg mb-3"
                        />
                      )}
                      {post.caption && (
                        <p className="text-sm text-gray-700 line-clamp-2 mb-2">
                          {post.caption}
                        </p>
                      )}
                      {post.platforms && post.platforms.length > 0 && (
                        <div className="flex gap-1 flex-wrap">
                          {post.platforms.map(platform => (
                            <span 
                              key={platform}
                              className="px-2 py-0.5 text-xs bg-[#6365F1]/10 text-[#6365F1] rounded-full"
                            >
                              {platform}
                            </span>
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Loading Indicator */}
          {loading && (
            <div className="text-center py-4 text-gray-500 text-sm">
              Loading posts...
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Calendar;
