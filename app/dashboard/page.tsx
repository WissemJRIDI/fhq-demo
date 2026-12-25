'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useChat } from '@/contexts/ChatContext'
import { hapticFeedback } from '@/lib/haptic'
import { formatDistanceToNow } from 'date-fns'
import { 
  HeartIcon, 
  ChatBubbleOvalLeftIcon,
  PlusIcon,
  PhotoIcon,
  SparklesIcon,
  XMarkIcon,
  FaceSmileIcon,
  PaperAirplaneIcon,
  FireIcon,
  HandThumbUpIcon
} from '@heroicons/react/24/outline'
import { 
  HeartIcon as HeartSolidIcon,
  HandThumbUpIcon as ThumbUpSolidIcon,
  FaceSmileIcon as SmileSolidIcon,
  FireIcon as FireSolidIcon
} from '@heroicons/react/24/solid'
import { toast } from 'react-hot-toast'
import Image from 'next/image'

interface Post {
  id: string
  content: string
  image?: string
  createdAt: string
  author: {
    id: string
    name: string
    lastname: string
    avatar?: string
  }
  reactions: Array<{
    id: string
    type: string
    user: {
      id: string
      name: string
      lastname: string
    }
  }>
  _count: {
    reactions: number
  }
}

const reactionTypes = [
  { type: 'like', icon: HandThumbUpIcon, solidIcon: ThumbUpSolidIcon, color: 'text-blue-500', label: '👍' },
  { type: 'love', icon: HeartIcon, solidIcon: HeartSolidIcon, color: 'text-red-500', label: '❤️' },
  { type: 'laugh', icon: FaceSmileIcon, solidIcon: SmileSolidIcon, color: 'text-yellow-500', label: '😂' },
  { type: 'fire', icon: FireIcon, solidIcon: FireSolidIcon, color: 'text-orange-500', label: '🔥' }
]

export default function DashboardPage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [newPost, setNewPost] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { user, token } = useAuth()
  const { emitEvent, socket } = useChat()

  const fetchPosts = useCallback(async () => {
    try {
      const response = await fetch('/api/posts', {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setPosts(data)
      }
    } catch (error) {
      console.error('Error fetching posts:', error)
      toast.error('Failed to load posts')
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  // Listen for real-time post updates
  useEffect(() => {
    const handleRefreshPosts = (event: CustomEvent) => {
      const { post, postId, reaction, type, userId } = event.detail
      
      if (post) {
        // New post created
        setPosts(prev => [post, ...prev])
      } else if (postId && reaction && type && userId) {
        // Post reaction update
        setPosts(prev => prev.map(p => {
          if (p.id === postId) {
            if (type === 'add') {
              return {
                ...p,
                reactions: [...p.reactions, reaction],
                _count: { reactions: p._count.reactions + 1 }
              }
            } else if (type === 'remove') {
              return {
                ...p,
                reactions: p.reactions.filter(r => r.id !== reaction.id),
                _count: { reactions: p._count.reactions - 1 }
              }
            }
          }
          return p
        }))
      } else {
        // General refresh
        fetchPosts()
      }
    }

    window.addEventListener('refreshPosts', handleRefreshPosts as EventListener)
    
    return () => {
      window.removeEventListener('refreshPosts', handleRefreshPosts as EventListener)
    }
  }, [fetchPosts])

  const createPost = async () => {
    if (!newPost.trim()) return

    hapticFeedback.input.submit()
    setSubmitting(true)
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: newPost,
        }),
      })

      if (response.ok) {
        const post = await response.json()
        setPosts([post, ...posts])
        setNewPost('')
        setShowCreatePost(false)
        toast.success('Post created successfully!')
        
        // Emit real-time event
        emitEvent('postCreated', post)
      } else {
        toast.error('Failed to create post')
      }
    } catch (error) {
      console.error('Error creating post:', error)
      toast.error('Failed to create post')
    } finally {
      setSubmitting(false)
    }
  }

  const toggleReaction = async (postId: string) => {
    try {
      const existingReaction = posts
        .find(p => p.id === postId)
        ?.reactions.find(r => r.user.id === user?.id)

      if (existingReaction) {
        // Remove reaction
        const response = await fetch(`/api/posts/${postId}/reactions`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        })

        if (response.ok) {
          setPosts(posts.map(post => 
            post.id === postId 
              ? {
                  ...post,
                  reactions: post.reactions.filter(r => r.user.id !== user?.id),
                  _count: { reactions: post._count.reactions - 1 }
                }
              : post
          ))
          
          // Emit real-time event
          emitEvent('postReaction', {
            postId,
            reaction: existingReaction,
            type: 'remove'
          })
        }
      } else {
        // Add reaction
        const response = await fetch(`/api/posts/${postId}/reactions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ type: 'like' }),
        })

        if (response.ok) {
          const reaction = await response.json()
          setPosts(posts.map(post => 
            post.id === postId 
              ? {
                  ...post,
                  reactions: [...post.reactions, reaction],
                  _count: { reactions: post._count.reactions + 1 }
                }
              : post
          ))
          
          // Emit real-time event
          emitEvent('postReaction', {
            postId,
            reaction,
            type: 'add'
          })
        }
      }
    } catch (error) {
      console.error('Error toggling reaction:', error)
      toast.error('Failed to update reaction')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 dark:border-blue-800"></div>
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent absolute top-0 left-0"></div>
          <SparklesIcon className="h-6 w-6 text-blue-500 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6 lg:px-8 animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold gradient-text mb-2">Posts</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400 font-medium">
            Share updates and connect with your community
          </p>
        </div>
      </div>

      {/* Create Post Button */}
      <div className="mb-8">
        <button
          onClick={() => setShowCreatePost(true)}
          className="
            w-full p-6 text-left card hover:shadow-2xl
            transform transition-all duration-300 hover:scale-[1.02]
            group cursor-pointer
          "
        >
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/10">
              <span className="text-blue-600 dark:text-blue-300 font-bold text-lg">
                {user?.name?.[0]}{user?.lastname?.[0]}
              </span>
            </div>
            <div className="flex-1">
              <span className="text-gray-500 dark:text-gray-400 text-lg font-medium group-hover:text-gray-700 dark:group-hover:text-gray-300 transition-colors">
                What&apos;s on your mind, {user?.name}?
              </span>
            </div>
            <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <PlusIcon className="h-6 w-6 text-blue-500" />
            </div>
          </div>
        </button>
      </div>

      {/* Create Post Modal */}
      {showCreatePost && (
        <div className="fixed inset-0 modal-overlay flex items-center justify-center z-50 animate-fade-in">
          <div className="modal-content rounded-2xl p-8 w-full max-w-lg mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create Post</h3>
              <button
                onClick={() => setShowCreatePost(false)}
                className="
                  p-2 rounded-2xl
                  bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                  text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
                  shadow-lg hover:shadow-xl transition-all duration-200
                  transform hover:scale-105 active:scale-95
                "
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-blue-600 dark:text-blue-300 font-bold">
                    {user?.name?.[0]}{user?.lastname?.[0]}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-gray-100">{user?.name} {user?.lastname}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">Sharing with community</p>
                </div>
              </div>

              <textarea
                value={newPost}
                onChange={(e) => setNewPost(e.target.value)}
                placeholder="Share something with your community..."
                className="
                  w-full h-32 px-4 py-3 rounded-2xl border-0 resize-none
                  bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700
                  text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                  shadow-inner shadow-gray-200/50 dark:shadow-gray-900/50
                  focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:shadow-lg
                  transition-all duration-200 backdrop-blur-sm font-medium
                "
                autoFocus
              />

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setShowCreatePost(false)}
                  className="btn-secondary"
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  onClick={createPost}
                  disabled={!newPost.trim() || submitting}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <div className="flex items-center space-x-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Posting...</span>
                    </div>
                  ) : (
                    'Share Post'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Posts */}
      <div className="space-y-6">
        {posts.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <ChatBubbleOvalLeftIcon className="h-8 w-8 text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">No posts yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">Be the first to share something with the community!</p>
            <button
              onClick={() => setShowCreatePost(true)}
              className="btn-primary"
            >
              Create First Post
            </button>
          </div>
        ) : (
          posts.map((post) => {
            const userReaction = post.reactions.find(r => r.user.id === user?.id)
            const hasLiked = !!userReaction

            return (
              <div key={post.id} className="card hover:shadow-2xl transform transition-all duration-300 hover:scale-[1.02] animate-slide-up">
                {/* Post Header */}
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/10">
                    <span className="text-blue-600 dark:text-blue-300 font-bold text-lg">
                      {post.author.name[0]}{post.author.lastname[0]}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 dark:text-gray-100">
                      {post.author.name} {post.author.lastname}
                    </h4>
                    <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                      {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>

                {/* Post Content */}
                <div className="mb-4">
                  <p className="text-gray-900 dark:text-gray-100 leading-relaxed font-medium">
                    {post.content}
                  </p>
                </div>

                {/* Post Image */}
                {post.image && (
                  <div className="mb-4 rounded-2xl overflow-hidden shadow-lg">
                    <Image
                      src={post.image}
                      alt="Post image"
                      width={600}
                      height={400}
                      className="w-full h-auto object-cover"
                    />
                  </div>
                )}

                {/* Post Actions */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-200/50 dark:border-gray-700/50">
                  <button
                    onClick={() => toggleReaction(post.id)}
                    className={`
                      flex items-center space-x-2 px-4 py-2 rounded-2xl font-semibold
                      transition-all duration-200 transform hover:scale-105 active:scale-95
                      ${hasLiked
                        ? `
                          bg-gradient-to-r from-red-500 to-pink-500 text-white
                          shadow-lg shadow-red-500/25 hover:shadow-xl hover:shadow-red-500/30
                        `
                        : `
                          bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                          text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100
                          shadow-lg hover:shadow-xl
                        `
                      }
                    `}
                  >
                    {hasLiked ? (
                      <HeartSolidIcon className="h-5 w-5" />
                    ) : (
                      <HeartIcon className="h-5 w-5" />
                    )}
                    <span>{post._count.reactions}</span>
                  </button>

                  <div className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {post._count.reactions > 0 && (
                      <span>
                        {post._count.reactions === 1 ? '1 like' : `${post._count.reactions} likes`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
} 