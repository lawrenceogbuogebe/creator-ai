import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PenTool, Calendar, TrendingUp, Eye, Heart, Share2 } from 'lucide-react';
import { getUser } from '@/lib/utils';
import { analyticsAPI, postsAPI } from '@/lib/api';
import { toast } from 'sonner';

const Dashboard = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [analytics, setAnalytics] = useState(null);
  const [recentPosts, setRecentPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchDashboardData();
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    try {
      const [analyticsRes, postsRes] = await Promise.all([
        analyticsAPI.getAnalytics(user.id),
        postsAPI.getUserPosts(user.id),
      ]);
      setAnalytics(analyticsRes.data.summary);
      setRecentPosts(postsRes.data.posts.slice(0, 5));
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const stats = analytics ? [
    { label: 'Total Posts', value: analytics.total_posts, icon: <PenTool />, color: 'from-blue-500 to-blue-600' },
    { label: 'Scheduled', value: analytics.scheduled_posts, icon: <Calendar />, color: 'from-purple-500 to-purple-600' },
    { label: 'Impressions', value: analytics.total_impressions?.toLocaleString(), icon: <Eye />, color: 'from-green-500 to-green-600' },
    { label: 'Engagement Rate', value: `${analytics.engagement_rate}%`, icon: <TrendingUp />, color: 'from-pink-500 to-pink-600' },
  ] : [];

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-4xl font-heading font-bold mb-2">Welcome back, {user.name}! 👋</h1>
          <p className="text-gray-600">Here's what's happening with your content today</p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card 
            data-testid="quick-action-new-post"
            className="p-6 glass border-white/40 card-hover cursor-pointer" 
            onClick={() => navigate('/composer')}
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#6365F1] to-[#8B5CF6] flex items-center justify-center text-white">
                <PenTool className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-lg">Create New Post</h3>
                <p className="text-sm text-gray-600">Start composing</p>
              </div>
            </div>
          </Card>

          <Card 
            data-testid="quick-action-calendar"
            className="p-6 glass border-white/40 card-hover cursor-pointer" 
            onClick={() => navigate('/calendar')}
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00C2A8] to-[#00E5CC] flex items-center justify-center text-white">
                <Calendar className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-lg">View Calendar</h3>
                <p className="text-sm text-gray-600">Schedule posts</p>
              </div>
            </div>
          </Card>

          <Card 
            data-testid="quick-action-analytics"
            className="p-6 glass border-white/40 card-hover cursor-pointer" 
            onClick={() => navigate('/analytics')}
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-pink-500 to-pink-600 flex items-center justify-center text-white">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-lg">Analytics</h3>
                <p className="text-sm text-gray-600">View insights</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          {loading ? (
            <div className="col-span-4 text-center py-12">Loading...</div>
          ) : (
            stats.map((stat, index) => (
              <Card key={index} className="p-6 glass border-white/40">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center text-white`}>
                    {stat.icon}
                  </div>
                </div>
                <div className="text-3xl font-heading font-bold mb-1">{stat.value}</div>
                <div className="text-sm text-gray-600">{stat.label}</div>
              </Card>
            ))
          )}
        </div>

        {/* Recent Posts */}
        <Card className="p-6 glass border-white/40">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-heading font-bold">Recent Posts</h2>
            <Button 
              data-testid="view-all-posts-btn"
              variant="outline"
              onClick={() => navigate('/calendar')}
            >
              View All
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-12">Loading posts...</div>
          ) : recentPosts.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">No posts yet. Create your first post!</p>
              <Button 
                data-testid="create-first-post-btn"
                onClick={() => navigate('/composer')}
                className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
              >
                Create Post
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {recentPosts.map((post) => (
                <div 
                  key={post.id} 
                  data-testid={`recent-post-${post.id}`}
                  className="flex items-center justify-between p-4 rounded-lg bg-white/50 border border-gray-200 hover:border-[#6365F1] transition-colors cursor-pointer"
                  onClick={() => navigate(`/composer/${post.id}`)}
                >
                  <div className="flex items-center space-x-4">
                    {post.media_url && (
                      <img src={post.media_url} alt="Post" className="w-16 h-16 rounded-lg object-cover" />
                    )}
                    <div>
                      <p className="font-medium text-sm line-clamp-1">
                        {post.caption || 'No caption'}
                      </p>
                      <div className="flex items-center space-x-4 mt-1">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          post.status === 'published' ? 'bg-green-100 text-green-700' :
                          post.status === 'scheduled' ? 'bg-blue-100 text-blue-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {post.status}
                        </span>
                        <span className="text-xs text-gray-500">
                          {post.platforms?.join(', ') || 'No platforms'}
                        </span>
                      </div>
                    </div>
                  </div>
                  {post.analytics && (
                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                      <div className="flex items-center space-x-1">
                        <Eye className="w-4 h-4" />
                        <span>{post.analytics.impressions}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Heart className="w-4 h-4" />
                        <span>{post.analytics.likes}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Share2 className="w-4 h-4" />
                        <span>{post.analytics.shares}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
