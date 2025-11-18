import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Upload, Sparkles, Image as ImageIcon, Calendar, Send, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { getUser } from '@/lib/utils';
import { composerAPI, postsAPI } from '@/lib/api';

const Composer = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const [currentPostId, setCurrentPostId] = useState(postId || null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [captionVariations, setCaptionVariations] = useState([]);
  const [thumbnail, setThumbnail] = useState(null);
  const [platforms, setPlatforms] = useState([]);
  const [tone, setTone] = useState('professional');
  const [promptText, setPromptText] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  const platformOptions = [
    { id: 'instagram', label: 'Instagram', icon: '📸' },
    { id: 'facebook', label: 'Facebook', icon: '👍' },
    { id: 'x', label: 'X (Twitter)', icon: '🐦' },
    { id: 'linkedin', label: 'LinkedIn', icon: '💼' },
    { id: 'tiktok', label: 'TikTok', icon: '🎵' },
    { id: 'youtube', label: 'YouTube', icon: '🎥' },
  ];

  const toneOptions = [
    { value: 'professional', label: 'Professional' },
    { value: 'playful', label: 'Playful' },
    { value: 'inspirational', label: 'Inspirational' },
    { value: 'friendly', label: 'Friendly' },
    { value: 'expert', label: 'Expert' },
  ];

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    if (postId) {
      loadPost(postId);
    }
  }, [user, postId, navigate]);

  const loadPost = async (id) => {
    try {
      const response = await postsAPI.getPostDetail(id);
      const post = response.data;
      setCurrentPostId(post.id);
      if (post.media_url) setMediaPreview(post.media_url);
      if (post.caption) setCaption(post.caption);
      if (post.thumbnail_url) setThumbnail(post.thumbnail_url);
      if (post.platforms) setPlatforms(post.platforms);
    } catch (error) {
      toast.error('Failed to load post');
    }
  };

  const onDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));

    // Upload immediately
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', user.id);
      
      const response = await composerAPI.upload(formData);
      setCurrentPostId(response.data.post_id);
      setMediaPreview(response.data.media_url);
      toast.success('Media uploaded successfully!');
    } catch (error) {
      toast.error('Failed to upload media');
    } finally {
      setLoading(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
      'video/*': ['.mp4', '.mov', '.avi'],
    },
    maxFiles: 1,
  });

  const handleGenerateCaptions = async () => {
    if (!currentPostId) {
      toast.error('Please upload media first');
      return;
    }

    setGenerating(true);
    try {
      const response = await composerAPI.generateCaptions({
        post_id: currentPostId,
        prompt: promptText || 'Create engaging social media captions',
        tone: tone,
        length: 'medium',
        platforms: platforms,
      });
      
      setCaptionVariations(response.data.captions);
      if (response.data.captions.length > 0) {
        setCaption(response.data.captions[0].caption_text);
      }
      toast.success('Captions generated successfully!');
    } catch (error) {
      toast.error('Failed to generate captions');
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateThumbnail = async () => {
    if (!currentPostId) {
      toast.error('Please upload media first');
      return;
    }

    setGenerating(true);
    try {
      const response = await composerAPI.generateThumbnail({
        post_id: currentPostId,
        prompt: promptText || 'Professional social media thumbnail',
        style: 'modern',
      });
      
      setThumbnail(response.data.thumbnail_url);
      toast.success('Thumbnail generated successfully!');
    } catch (error) {
      toast.error('Failed to generate thumbnail. This can take up to 60 seconds.');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateCaption = async () => {
    if (!currentPostId) return;
    
    try {
      await composerAPI.updateCaption(currentPostId, caption);
      toast.success('Caption saved!');
    } catch (error) {
      toast.error('Failed to save caption');
    }
  };

  const handleUpdatePlatforms = async () => {
    if (!currentPostId) return;
    
    try {
      await composerAPI.updatePlatforms(currentPostId, platforms);
      toast.success('Platforms updated!');
    } catch (error) {
      toast.error('Failed to update platforms');
    }
  };

  const handleSchedule = async () => {
    if (!currentPostId) {
      toast.error('Please upload media first');
      return;
    }

    if (!scheduledDate) {
      toast.error('Please select a date and time');
      return;
    }

    setLoading(true);
    try {
      await composerAPI.schedule({
        post_id: currentPostId,
        scheduled_for: new Date(scheduledDate).toISOString(),
        timezone: 'UTC',
      });
      toast.success('Post scheduled successfully!');
      navigate('/calendar');
    } catch (error) {
      toast.error('Failed to schedule post');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!currentPostId) {
      toast.error('Please upload media first');
      return;
    }

    if (platforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }

    setLoading(true);
    try {
      await composerAPI.publish(currentPostId);
      toast.success('Post published successfully! 🚀');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to publish post');
    } finally {
      setLoading(false);
    }
  };

  const togglePlatform = (platformId) => {
    setPlatforms(prev => 
      prev.includes(platformId)
        ? prev.filter(p => p !== platformId)
        : [...prev, platformId]
    );
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-4xl font-heading font-bold mb-2">Content Composer ✨</h1>
          <p className="text-gray-600">Create viral posts in seconds with AI</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Media & AI Controls */}
          <div className="space-y-6">
            {/* Media Upload */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">1. Upload Media</h2>
              
              {!mediaPreview ? (
                <div
                  {...getRootProps()}
                  data-testid="media-dropzone"
                  className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
                    isDragActive ? 'border-[#6365F1] bg-[#6365F1]/5' : 'border-gray-300 hover:border-[#6365F1]'
                  }`}
                >
                  <input {...getInputProps()} />
                  <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                  <p className="text-gray-600 mb-2">
                    {isDragActive ? 'Drop your file here' : 'Drag & drop your media here'}
                  </p>
                  <p className="text-sm text-gray-500">or click to browse (Images & Videos)</p>
                </div>
              ) : (
                <div className="relative">
                  <img 
                    src={mediaPreview} 
                    alt="Preview" 
                    data-testid="media-preview"
                    className="w-full rounded-lg max-h-96 object-cover"
                  />
                  <Button
                    data-testid="remove-media-btn"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => {
                      setMediaPreview(null);
                      setMediaFile(null);
                    }}
                  >
                    Remove
                  </Button>
                </div>
              )}
            </Card>

            {/* AI Controls */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">2. AI Generation</h2>
              
              <div className="space-y-4">
                <div>
                  <Label>Content Prompt (Optional)</Label>
                  <Input
                    data-testid="prompt-input"
                    placeholder="e.g., 'Exciting product launch announcement'"
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Tone</Label>
                  <Select value={tone} onValueChange={setTone}>
                    <SelectTrigger data-testid="tone-select" className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {toneOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    data-testid="generate-captions-btn"
                    onClick={handleGenerateCaptions}
                    disabled={generating || !currentPostId}
                    className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
                  >
                    <Sparkles className="w-4 h-4 mr-2" />
                    {generating ? 'Generating...' : 'Generate Captions'}
                  </Button>
                  
                  <Button
                    data-testid="generate-thumbnail-btn"
                    onClick={handleGenerateThumbnail}
                    disabled={generating || !currentPostId}
                    className="bg-gradient-to-r from-[#00C2A8] to-[#00E5CC] text-white"
                  >
                    <ImageIcon className="w-4 h-4 mr-2" />
                    {generating ? 'Generating...' : 'Generate Thumbnail'}
                  </Button>
                </div>
              </div>
            </Card>

            {/* Generated Thumbnail */}
            {thumbnail && (
              <Card className="p-6 glass border-white/40">
                <h3 className="text-lg font-heading font-semibold mb-3">Generated Thumbnail</h3>
                <img 
                  src={thumbnail} 
                  alt="Thumbnail" 
                  data-testid="generated-thumbnail"
                  className="w-full rounded-lg"
                />
              </Card>
            )}
          </div>

          {/* Right Column - Caption & Publishing */}
          <div className="space-y-6">
            {/* Caption Editor */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">3. Edit Caption</h2>
              
              <Textarea
                data-testid="caption-textarea"
                placeholder="Write your caption or generate with AI..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                onBlur={handleUpdateCaption}
                className="min-h-[200px] mb-4"
              />

              {captionVariations.length > 0 && (
                <div className="space-y-2">
                  <Label>AI Suggestions:</Label>
                  {captionVariations.map((variation, index) => (
                    <div
                      key={index}
                      data-testid={`caption-variation-${index}`}
                      onClick={() => setCaption(variation.caption_text)}
                      className="p-3 rounded-lg bg-white/70 border border-gray-200 hover:border-[#6365F1] cursor-pointer transition-colors"
                    >
                      <p className="text-sm line-clamp-2">{variation.caption_text}</p>
                      {variation.hashtags && (
                        <p className="text-xs text-gray-500 mt-1">
                          {variation.hashtags.slice(0, 3).join(' ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Platform Selection */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">4. Select Platforms</h2>
              
              <div className="grid grid-cols-2 gap-3">
                {platformOptions.map((platform) => (
                  <div
                    key={platform.id}
                    data-testid={`platform-${platform.id}`}
                    onClick={() => togglePlatform(platform.id)}
                    className={`flex items-center space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      platforms.includes(platform.id)
                        ? 'border-[#6365F1] bg-[#6365F1]/5'
                        : 'border-gray-200 hover:border-[#6365F1]/50'
                    }`}
                  >
                    <Checkbox checked={platforms.includes(platform.id)} />
                    <span className="text-2xl">{platform.icon}</span>
                    <span className="font-medium text-sm">{platform.label}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Scheduling */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">5. Schedule or Publish</h2>
              
              <div className="space-y-4">
                <div>
                  <Label>Schedule Date & Time (Optional)</Label>
                  <Input
                    data-testid="schedule-datetime-input"
                    type="datetime-local"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    data-testid="schedule-post-btn"
                    onClick={handleSchedule}
                    disabled={loading || !currentPostId}
                    variant="outline"
                    className="border-[#6365F1] text-[#6365F1] hover:bg-[#6365F1]/5"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Schedule
                  </Button>
                  
                  <Button
                    data-testid="publish-now-btn"
                    onClick={handlePublish}
                    disabled={loading || !currentPostId}
                    className="bg-gradient-to-r from-[#6365F1] to-[#8B5CF6] text-white"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {loading ? 'Publishing...' : 'Publish Now'}
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Composer;
