import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { CopyToClipboard } from 'react-copy-to-clipboard';
import Navbar from '@/components/Navbar';
import PopupPermissionDialog from '@/components/PopupPermissionDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Upload, Sparkles, Image as ImageIcon, Calendar as CalendarIcon, Send, Copy, Check, X, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { cn, getUser } from '@/lib/utils';
import { composerAPI, postsAPI, socialAPI } from '@/lib/api';

const ComposerImproved = () => {
  const { postId } = useParams();
  const navigate = useNavigate();
  const user = getUser();
  const [currentPostId, setCurrentPostId] = useState(postId || null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [captionVariations, setCaptionVariations] = useState([]);
  const [thumbnail, setThumbnail] = useState(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [connectedAccounts, setConnectedAccounts] = useState([]);
  const [tone, setTone] = useState('professional');
  const [promptText, setPromptText] = useState('');
  const [scheduledDate, setScheduledDate] = useState(undefined);
  const [scheduledTime, setScheduledTime] = useState('12:00');
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [showPopupDialog, setShowPopupDialog] = useState(false);
  const [pendingPlatform, setPendingPlatform] = useState(null);
  const [pendingOAuthUrl, setPendingOAuthUrl] = useState(null);

  const platformOptions = [
    { 
      id: 'instagram', 
      label: 'Instagram', 
      logo: 'https://upload.wikimedia.org/wikipedia/commons/a/a5/Instagram_icon.png',
      color: '#E4405F'
    },
    { 
      id: 'facebook', 
      label: 'Facebook', 
      logo: 'https://upload.wikimedia.org/wikipedia/commons/5/51/Facebook_f_logo_%282019%29.svg',
      color: '#1877F2'
    },
    { 
      id: 'x', 
      label: 'X (Twitter)', 
      logo: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTE4LjI0NCAyLjI1SDIxLjU1MkwxNC4zMjUgMTAuNTFMMjIuODI3IDIxLjc1SDE2LjE3TDEwLjk1NiAxNC45MzNMNC45OSAyMS43NUgxLjY4TDkuNDEgMTIuOTE1TDEuMjU0IDIuMjVINy45OEwxMi43NTMgOC40ODE1TDE4LjI0NCAyLjI1Wk0xNy4wODMgMTkuNzdIMTkuMDE2TDcuMDg0IDQuMTI2SDUuMDUzTDE3LjA4MyAxOS43N1oiIGZpbGw9ImJsYWNrIi8+Cjwvc3ZnPg==',
      color: '#000000'
    },
    { 
      id: 'tiktok', 
      label: 'TikTok', 
      logo: 'https://sf-tb-sg.ibytedtos.com/obj/eden-sg/uhtyvueh7nulogpoguhm/tiktok-icon2.png',
      color: '#000000'
    },
    { 
      id: 'youtube', 
      label: 'YouTube', 
      logo: 'https://upload.wikimedia.org/wikipedia/commons/0/09/YouTube_full-color_icon_%282017%29.svg',
      color: '#FF0000'
    },
    { 
      id: 'whatsapp', 
      label: 'WhatsApp Status', 
      logo: 'https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg',
      color: '#25D366'
    },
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
    loadConnectedAccounts();
    if (postId) {
      loadPost(postId);
    }
  }, [user, postId, navigate]);

  const loadConnectedAccounts = async () => {
    try {
      const response = await socialAPI.getAccounts(user.id);
      setConnectedAccounts(response.data.accounts);
    } catch (error) {
      console.error('Failed to load connected accounts');
    }
  };

  const loadPost = async (id) => {
    try {
      const response = await postsAPI.getPostDetail(id);
      const post = response.data;
      setCurrentPostId(post.id);
      if (post.media_url) setMediaPreview(post.media_url);
      if (post.caption) setCaption(post.caption);
      if (post.thumbnail_url) setThumbnail(post.thumbnail_url);
      if (post.platforms) setSelectedPlatforms(post.platforms);
    } catch (error) {
      toast.error('Failed to load post');
    }
  };

  const onDrop = async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    
    const file = acceptedFiles[0];
    setMediaFile(file);
    const preview = URL.createObjectURL(file);
    setMediaPreview(preview);

    setIsUploading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('user_id', user.id);
      
      // Realistic progress simulation
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 95) {
            clearInterval(progressInterval);
            return 95;
          }
          // Faster at start, slower towards end (realistic upload behavior)
          if (prev < 30) return prev + 15;
          if (prev < 60) return prev + 10;
          if (prev < 80) return prev + 5;
          return prev + 3;
        });
      }, 150);
      
      const response = await composerAPI.upload(formData);
      
      clearInterval(progressInterval);
      setUploadProgress(100);
      
      setCurrentPostId(response.data.post_id);
      setMediaPreview(response.data.media_url);
      
      // Show success briefly
      setTimeout(() => {
        toast.success('Media uploaded! Ready for AI analysis ✨');
      }, 300);
      
    } catch (error) {
      toast.error('Failed to upload media');
      setMediaPreview(null);
      setMediaFile(null);
      setUploadProgress(0);
    } finally {
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
      }, 800);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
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
    setCaptionVariations([]); // Clear previous variations
    
    // Show progress toasts
    const loadingToast = toast.loading('AI is crafting your viral captions...', { duration: Infinity });
    
    try {
      const response = await composerAPI.generateCaptions({
        post_id: currentPostId,
        prompt: promptText || 'Create engaging, viral-worthy social media captions',
        tone: tone,
        length: 'medium',
        platforms: selectedPlatforms.length > 0 ? selectedPlatforms : ['instagram', 'facebook', 'x'],
      });
      
      toast.dismiss(loadingToast);
      
      if (response.data.captions && response.data.captions.length > 0) {
        setCaptionVariations(response.data.captions);
        setCaption(response.data.captions[0].caption_text);
        toast.success(`✨ Generated ${response.data.captions.length} viral captions! Click to use any.`);
      } else {
        throw new Error('No captions received');
      }
    } catch (error) {
      toast.dismiss(loadingToast);
      console.error('Caption generation error:', error);
      toast.error('Failed to generate captions. Please try again or adjust your prompt.');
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
    toast.info('Generating thumbnail... This may take up to 60 seconds', { duration: 5000 });
    
    try {
      const response = await composerAPI.generateThumbnail({
        post_id: currentPostId,
        prompt: promptText || 'Professional social media thumbnail',
        style: 'modern',
      });
      
      setThumbnail(response.data.thumbnail_url);
      toast.success('Thumbnail generated! 🎨');
    } catch (error) {
      toast.error('Thumbnail generation failed. It can take up to 60 seconds, please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePlatformToggle = async (platformId) => {
    const isCurrentlySelected = selectedPlatforms.includes(platformId);
    const isConnected = connectedAccounts.some(acc => acc.platform === platformId);

    if (!isConnected && !isCurrentlySelected) {
      // Need to connect this platform
      try {
        const response = await socialAPI.getOAuthUrl(platformId, user.id);
        
        if (response.data.mock_mode) {
          // Mock mode - auto-connect
          toast.info(`Connecting to ${platformId}...`);
          const connectResponse = await socialAPI.connect(user.id, platformId);
          toast.success(`${platformId} connected!`);
          await loadConnectedAccounts();
          setSelectedPlatforms([...selectedPlatforms, platformId]);
        } else if (response.data.direct_connect) {
          // Direct connect (like WhatsApp) - no OAuth popup needed
          toast.info(`Connecting to ${platformId}...`);
          const connectResponse = await socialAPI.connect(user.id, platformId);
          toast.success(`${platformId} connected!`);
          await loadConnectedAccounts();
          setSelectedPlatforms([...selectedPlatforms, platformId]);
        } else {
          // Real OAuth - show permission dialog first
          const oauthUrl = response.data.oauth_url;
          setPendingPlatform(platformId);
          setPendingOAuthUrl(oauthUrl);
          setShowPopupDialog(true);
        }
      } catch (error) {
        toast.error(`Failed to connect ${platformId}`);
      }
    } else {
      // Toggle selection
      setSelectedPlatforms(prev => 
        prev.includes(platformId)
          ? prev.filter(p => p !== platformId)
          : [...prev, platformId]
      );
    }
  };

  const handleDisconnect = async (accountId, platform) => {
    try {
      await socialAPI.disconnect(accountId);
      toast.success(`${platform} disconnected`);
      setSelectedPlatforms(prev => prev.filter(p => p !== platform));
      await loadConnectedAccounts();
    } catch (error) {
      toast.error('Failed to disconnect');
    }
  };

  const handleProceedWithOAuth = () => {
    setShowPopupDialog(false);
    
    const platformId = pendingPlatform;
    const oauthUrl = pendingOAuthUrl;
    
    const popupWidth = 600;
    const popupHeight = 700;
    const left = window.screen.width / 2 - popupWidth / 2;
    const top = window.screen.height / 2 - popupHeight / 2;
    
    toast.info(`Opening ${platformId} login popup...`);
    
    const popup = window.open(
      oauthUrl,
      'oauth-popup',
      `width=${popupWidth},height=${popupHeight},left=${left},top=${top},toolbar=no,menubar=no,scrollbars=yes`
    );
    
    // Listen for messages from popup
    const messageHandler = async (event) => {
      // Security: validate origin in production
      if (event.data.type === 'oauth-success' && event.data.platform === platformId) {
        toast.success(`${platformId.charAt(0).toUpperCase() + platformId.slice(1)} connected successfully! 🎉`);
        await loadConnectedAccounts();
        setSelectedPlatforms([...selectedPlatforms, platformId]);
        window.removeEventListener('message', messageHandler);
      } else if (event.data.type === 'oauth-error' && event.data.platform === platformId) {
        const errorMessages = {
          'auth_failed': 'Authentication failed. Please try again.',
          'no_pages': 'No Facebook Page found. Please create a Page first.',
          'no_instagram': 'No Instagram Business Account linked. Please link your Instagram to your Facebook Page.',
          'oauth_failed': 'Connection failed. Please try again.'
        };
        toast.error(errorMessages[event.data.error] || 'Connection failed');
        window.removeEventListener('message', messageHandler);
      }
    };
    
    window.addEventListener('message', messageHandler);
    
    // Check if popup was blocked
    if (!popup || popup.closed) {
      toast.error('Popup blocked! Please allow popups for this site and try again.');
      window.removeEventListener('message', messageHandler);
    }
    
    // Reset pending state
    setPendingPlatform(null);
    setPendingOAuthUrl(null);
  };

  const handleCancelOAuth = () => {
    setShowPopupDialog(false);
    setPendingPlatform(null);
    setPendingOAuthUrl(null);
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

  const handleSchedule = async () => {
    if (!currentPostId) {
      toast.error('Please upload media first');
      return;
    }

    if (!scheduledDate) {
      toast.error('Please select a date');
      return;
    }

    setLoading(true);
    try {
      const dateTimeString = `${format(scheduledDate, 'yyyy-MM-dd')}T${scheduledTime}:00`;
      await composerAPI.schedule({
        post_id: currentPostId,
        scheduled_for: new Date(dateTimeString).toISOString(),
        timezone: 'UTC',
      });
      toast.success('Post scheduled successfully! 📅');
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

    if (selectedPlatforms.length === 0) {
      toast.error('Please select at least one platform');
      return;
    }

    setLoading(true);
    try {
      await composerAPI.updatePlatforms(currentPostId, selectedPlatforms);
      await composerAPI.publish(currentPostId);
      toast.success('Post published successfully! 🚀');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to publish post');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text, index) => {
    setCopiedIndex(index);
    toast.success('Caption copied!');
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  if (!user) return null;

  const getConnectedAccount = (platformId) => {
    return connectedAccounts.find(acc => acc.platform === platformId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-blue-50 to-purple-50">
      <Navbar />
      
      {/* Popup Permission Dialog */}
      <PopupPermissionDialog
        platform={pendingPlatform}
        show={showPopupDialog}
        onProceed={handleProceedWithOAuth}
        onCancel={handleCancelOAuth}
      />
      
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-6">
          <h1 className="text-4xl font-heading font-bold mb-2">Content Composer ✨</h1>
          <p className="text-gray-600">Create viral posts with AI-powered caption & thumbnail generation</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Media Upload */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">1. Upload Media</h2>
              
              {!mediaPreview ? (
                <div>
                  <div
                    {...getRootProps()}
                    data-testid="media-dropzone"
                    className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${
                      isDragActive ? 'border-[#6365F1] bg-[#6365F1]/5' : 
                      isUploading ? 'border-[#6365F1] bg-[#6365F1]/5 pointer-events-none' :
                      'border-gray-300 hover:border-[#6365F1]'
                    }`}
                  >
                    <input {...getInputProps()} disabled={isUploading} />
                    {isUploading ? (
                      <Loader2 className="w-12 h-12 mx-auto mb-4 text-[#6365F1] animate-spin" />
                    ) : (
                      <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                    )}
                    <p className="text-gray-600 mb-2">
                      {isUploading ? 'Uploading your media...' :
                       isDragActive ? 'Drop your file here' : 
                       'Drag & drop your media here'}
                    </p>
                    {!isUploading && (
                      <p className="text-sm text-gray-500">or click to browse (Images & Videos)</p>
                    )}
                  </div>
                  
                  {isUploading && (
                    <div className="mt-4 bg-white/80 backdrop-blur-sm p-4 rounded-lg border border-[#6365F1]/20">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-700">Uploading...</span>
                        <span className="text-lg font-bold text-[#6365F1]">{uploadProgress}%</span>
                      </div>
                      <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                        <div 
                          className="h-full bg-gradient-to-r from-[#6365F1] via-[#8B5CF6] to-[#6365F1] transition-all duration-300 animate-pulse"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-2 text-center">Please wait while we upload your media</p>
                    </div>
                  )}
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
            <Card className="p-6 glass border-white/40 relative">
              {generating && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
                  <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin text-[#6365F1] mx-auto mb-3" />
                    <p className="text-sm font-medium text-gray-700">AI is analyzing and generating...</p>
                    <p className="text-xs text-gray-500 mt-1">This may take 10-30 seconds</p>
                  </div>
                </div>
              )}
              
              <h2 className="text-xl font-heading font-semibold mb-4">2. AI Generation</h2>
              
              <div className="space-y-4">
                <div>
                  <Label>Content Context (Optional)</Label>
                  <Input
                    data-testid="prompt-input"
                    placeholder="e.g., 'Exciting product launch' or leave empty for image analysis"
                    value={promptText}
                    onChange={(e) => setPromptText(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-gray-500 mt-1">AI will analyze your image automatically</p>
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
                    {generating ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                    ) : (
                      <><Sparkles className="w-4 h-4 mr-2" /> Generate Captions</>
                    )}
                  </Button>
                  
                  <Button
                    data-testid="generate-thumbnail-btn"
                    onClick={handleGenerateThumbnail}
                    disabled={generating || !currentPostId}
                    className="bg-gradient-to-r from-[#00C2A8] to-[#00E5CC] text-white"
                  >
                    {generating ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Creating...</>
                    ) : (
                      <><ImageIcon className="w-4 h-4 mr-2" /> Generate Thumbnail</>
                    )}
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

          {/* Right Column */}
          <div className="space-y-6">
            {/* Caption Editor */}
            <Card className="p-6 glass border-white/40 relative">
              {generating && (
                <div className="absolute inset-0 bg-gradient-to-br from-[#6365F1]/5 to-[#8B5CF6]/5 backdrop-blur-sm rounded-xl flex items-center justify-center z-10">
                  <div className="text-center p-6">
                    <div className="relative">
                      <Sparkles className="w-16 h-16 text-[#6365F1] mx-auto mb-4 animate-pulse" />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="w-8 h-8 animate-spin text-[#8B5CF6]" />
                      </div>
                    </div>
                    <p className="text-lg font-semibold text-gray-800 mb-2">Crafting viral captions...</p>
                    <p className="text-sm text-gray-600">AI is analyzing your content</p>
                  </div>
                </div>
              )}
              
              <h2 className="text-xl font-heading font-semibold mb-4">3. Edit Caption</h2>
              
              <Textarea
                data-testid="caption-textarea"
                placeholder="Write your caption or generate with AI..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                onBlur={handleUpdateCaption}
                className="min-h-[150px] mb-4"
              />

              {captionVariations.length > 0 && (
                <div className="space-y-2">
                  <Label className="text-sm font-medium">AI Generated Variations (Click to use or copy):</Label>
                  {captionVariations.map((variation, index) => (
                    <div
                      key={index}
                      data-testid={`caption-variation-${index}`}
                      className="relative p-4 rounded-lg bg-white/70 border border-gray-200 hover:border-[#6365F1] transition-colors group"
                    >
                      <div 
                        onClick={() => setCaption(variation.caption_text)}
                        className="cursor-pointer pr-12"
                      >
                        <p className="text-sm mb-2">{variation.caption_text}</p>
                        {variation.hashtags && (
                          <p className="text-xs text-[#6365F1] mb-1">
                            {variation.hashtags.slice(0, 3).join(' ')}
                          </p>
                        )}
                        {variation.style && (
                          <p className="text-xs text-gray-500 italic">{variation.style}</p>
                        )}
                      </div>
                      
                      <CopyToClipboard 
                        text={variation.caption_text + '\n\n' + (variation.hashtags?.join(' ') || '')}
                        onCopy={() => handleCopy(variation.caption_text, index)}
                      >
                        <Button
                          size="sm"
                          variant="ghost"
                          className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                          data-testid={`copy-caption-${index}`}
                        >
                          {copiedIndex === index ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                      </CopyToClipboard>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Platform Selection */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">4. Select Platforms</h2>
              <p className="text-sm text-gray-600 mb-4">Click to connect and select platforms</p>
              
              <div className="grid grid-cols-2 gap-3">
                {platformOptions.map((platform) => {
                  const connectedAccount = getConnectedAccount(platform.id);
                  const isSelected = selectedPlatforms.includes(platform.id);
                  
                  return (
                    <div
                      key={platform.id}
                      data-testid={`platform-${platform.id}`}
                      className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        isSelected
                          ? 'border-[#6365F1] bg-[#6365F1]/5'
                          : 'border-gray-200 hover:border-[#6365F1]/50'
                      }`}
                    >
                      <div 
                        onClick={() => handlePlatformToggle(platform.id)}
                        className="flex items-center space-x-3"
                      >
                        <Checkbox checked={isSelected} />
                        <img 
                          src={platform.logo} 
                          alt={platform.label}
                          className="w-6 h-6 object-contain"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'block';
                          }}
                        />
                        <span 
                          className="text-2xl"
                          style={{ display: 'none' }}
                        >
                          {platform.id === 'instagram' ? '📸' :
                           platform.id === 'facebook' ? '👍' :
                           platform.id === 'x' ? '🐦' :
                           platform.id === 'linkedin' ? '💼' :
                           platform.id === 'tiktok' ? '🎵' :
                           platform.id === 'youtube' ? '🎥' : '💬'}
                        </span>
                        <div className="flex-1">
                          <p className="font-medium text-sm">{platform.label}</p>
                          {connectedAccount && (
                            <p className="text-xs text-gray-500">{connectedAccount.account_handle}</p>
                          )}
                        </div>
                      </div>
                      
                      {connectedAccount && (
                        <div className="mt-2 pt-2 border-t border-gray-200 flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <img 
                              src={connectedAccount.profile_pic_url} 
                              alt="Profile"
                              className="w-6 h-6 rounded-full"
                            />
                            <span className="text-xs text-green-600 font-medium">Connected</span>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDisconnect(connectedAccount.id, platform.id);
                            }}
                            className="h-6 px-2 text-xs"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      )}
                      
                      {!connectedAccount && (
                        <div className="mt-2">
                          <p className="text-xs text-gray-500">Click to connect</p>
                          {platform.id === 'instagram' && (
                            <p className="text-xs text-blue-600 mt-1 flex items-center">
                              <span className="mr-1">ℹ️</span>
                              Uses Facebook login
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

            {/* Scheduling */}
            <Card className="p-6 glass border-white/40">
              <h2 className="text-xl font-heading font-semibold mb-4">5. Schedule or Publish</h2>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          data-testid="schedule-date-btn"
                          variant="outline"
                          className={cn(
                            "w-full justify-start text-left font-normal mt-1",
                            !scheduledDate && "text-muted-foreground"
                          )}
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {scheduledDate ? format(scheduledDate, "PPP") : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={scheduledDate}
                          onSelect={setScheduledDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div>
                    <Label>Time</Label>
                    <Select value={scheduledTime} onValueChange={setScheduledTime}>
                      <SelectTrigger data-testid="schedule-time-select" className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }, (_, i) => {
                          const hour = i.toString().padStart(2, '0');
                          return [
                            <SelectItem key={`${hour}:00`} value={`${hour}:00`}>{hour}:00</SelectItem>,
                            <SelectItem key={`${hour}:30`} value={`${hour}:30`}>{hour}:30</SelectItem>
                          ];
                        }).flat()}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <Button
                    data-testid="schedule-post-btn"
                    onClick={handleSchedule}
                    disabled={loading || !currentPostId}
                    variant="outline"
                    className="border-[#6365F1] text-[#6365F1] hover:bg-[#6365F1]/5"
                  >
                    <CalendarIcon className="w-4 h-4 mr-2" />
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

export default ComposerImproved;
