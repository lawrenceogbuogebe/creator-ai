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

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-heading font-bold mb-2">Content Calendar 📅</h1>
            <p className="text-gray-600">Manage and schedule your posts</p>
          </div>
          <Button 
            data-testid="create-new-post-btn"
            onClick={() => navigate('/composer')} 
            className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
          >
            <PenTool className="w-4 h-4 mr-2" />
            New Post
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">Loading calendar...</div>
        ) : posts.length === 0 ? (
          <Card className="p-12 text-center glass border-white/40">
            <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-gray-600 mb-4">No scheduled posts yet</p>
            <Button 
              data-testid="schedule-first-post-btn"
              onClick={() => navigate('/composer')}
              className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
            >
              Schedule Your First Post
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => (
              <Card 
                key={post.id} 
                data-testid={`calendar-post-${post.id}`}
                className="p-6 glass border-white/40 card-hover cursor-pointer"
                onClick={() => navigate(`/composer/${post.id}`)}
              >
                {post.media_url && (
                  <img src={post.media_url} alt="Post" className="w-full h-48 object-cover rounded-lg mb-4" />
                )}
                <p className="text-sm font-medium mb-2 line-clamp-2">
                  {post.caption || 'No caption'}
                </p>
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    post.status === 'published' ? 'bg-green-100 text-green-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    {post.status}
                  </span>
                  <span className="text-xs text-gray-500">
                    {post.scheduled_for ? new Date(post.scheduled_for).toLocaleDateString() : 'Not scheduled'}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Calendar;
