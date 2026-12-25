'use client'

import { useState, useEffect, useRef } from 'react'
import { useChat, ChatProvider } from '@/contexts/ChatContext'
import { useAuth } from '@/contexts/AuthContext'
import { hapticFeedback } from '@/lib/haptic'
import { formatDistanceToNow } from 'date-fns'
import { 
  PlusIcon,
  PaperAirplaneIcon,
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  XMarkIcon,
  CheckIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline'
import MessageBubble from './components/MessageBubble'
import toast from 'react-hot-toast'

interface User {
  id: string
  name: string
  lastname: string
  roomNumber: string
  avatar?: string
}

interface ChatUser {
  id: string
  name: string
  lastname: string
  roomNumber: string
  avatar?: string
  isChat: boolean
  chatId?: string
  unreadCount?: number
  lastMessageTime?: string
  lastMessage?: {
    content: string
    time: string
    sender: string
  } | null
  isGroup?: boolean
  members?: any[]
}

function ChatPage() {
  const { 
    chats, 
    activeChat, 
    messages, 
    users, 
    loading, 
    setActiveChat, 
    sendMessage, 
    createChat, 
    fetchUsers, 
    markChatAsRead, 
    markAllMessagesAsRead,
    isUserOnline,
    getUserStatus
  } = useChat()
  const { user: currentUser } = useAuth()
  const [newMessage, setNewMessage] = useState('')
  const [showNewGroupChat, setShowNewGroupChat] = useState(false)
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [groupChatName, setGroupChatName] = useState('')
  const [showMobileChat, setShowMobileChat] = useState(false) // For mobile navigation
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim()) return

    hapticFeedback.message.sent()
    await sendMessage(newMessage)
    setNewMessage('')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setNewMessage(value)
    
    // Haptic feedback for typing
    if (value.length > 0) {
      hapticFeedback.message.typing()
    }
    
    // Mark all messages as read when user starts typing
    if (value.length === 1 && activeChat) { // First character typed
      markAllMessagesAsRead(activeChat.id)
    }
  }

  const handleCreateGroupChat = async () => {
    if (selectedUsers.length === 0) {
      hapticFeedback.error()
      toast.error('Please select at least one user')
      return
    }

    hapticFeedback.button()

    // Generate group name if not provided
    let finalGroupName = groupChatName.trim()
    if (!finalGroupName) {
      // Take first 3 users' names
      const selectedUserNames = selectedUsers
        .slice(0, 3)
        .map(userId => {
          const user = users.find(u => u.id === userId)
          return user ? `${user.name} ${user.lastname}` : 'Unknown'
        })
      
      if (selectedUsers.length > 3) {
        finalGroupName = `${selectedUserNames.join(', ')} and ${selectedUsers.length - 3} more`
      } else {
        finalGroupName = selectedUserNames.join(', ')
      }
    }

    const newChat = await createChat(finalGroupName, true, selectedUsers)
    if (newChat) {
      hapticFeedback.success()
      setShowNewGroupChat(false)
      setGroupChatName('')
      setSelectedUsers([])
      setActiveChat(newChat)
      setShowMobileChat(true) // Show chat on mobile
    } else {
      hapticFeedback.error()
    }
  }

  const toggleUserSelection = (userId: string) => {
    hapticFeedback.select()
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  // Combine users and chats into a unified list
  const getCombinedChatList = (): { existingChats: ChatUser[], newUsers: ChatUser[] } => {
    const existingChats: ChatUser[] = []
    const newUsers: ChatUser[] = []
    const processedUserIds = new Set<string>()

    console.log('getCombinedChatList - Current chats:', chats)
    console.log('getCombinedChatList - Current users:', users)

    // First, add ALL existing chats (both group and private) - regardless of message count
    chats.forEach(chat => {
      console.log('Processing chat:', chat.id, chat.name, chat.isGroup, chat.members)
      if (chat.isGroup) {
        // Group chat
        existingChats.push({
          id: chat.id,
          name: chat.name,
          lastname: '',
          roomNumber: '',
          isChat: true,
          chatId: chat.id,
          unreadCount: chat.unreadCount,
          lastMessageTime: chat.lastMessageTime || chat.updatedAt,
          lastMessage: getChatLastMessage(chat),
          isGroup: true,
          members: chat.members
        })
      } else {
        // Private chat - find the other user
        const otherMember = chat.members.find((m: any) => m.userId !== currentUser?.id)
        console.log('Private chat - other member:', otherMember)
        if (otherMember?.user) {
          processedUserIds.add(otherMember.user.id)
          console.log('Added user to processedUserIds:', otherMember.user.id)
          existingChats.push({
            id: otherMember.user.id,
            name: otherMember.user.name,
            lastname: otherMember.user.lastname,
            roomNumber: otherMember.user.roomNumber,
            avatar: otherMember.user.avatar,
            isChat: true,
            chatId: chat.id,
            unreadCount: chat.unreadCount,
            lastMessageTime: chat.lastMessageTime || chat.updatedAt,
            lastMessage: getChatLastMessage(chat),
            isGroup: false
          })
        }
      }
    })

    // Then, add users who don't have ANY existing chats
    users.forEach(user => {
      if (user.id !== currentUser?.id && !processedUserIds.has(user.id)) {
        console.log('Adding user to newUsers:', user.id, user.name, user.lastname)
        newUsers.push({
          id: user.id,
          name: user.name,
          lastname: user.lastname,
          roomNumber: user.roomNumber,
          avatar: user.avatar,
          isChat: false,
          isGroup: false
        })
      } else {
        console.log('Skipping user (already processed or is current user):', user.id, user.name, user.lastname)
      }
    })

    console.log('Final existingChats:', existingChats)
    console.log('Final newUsers:', newUsers)

    // Sort existing chats: unread messages first, then by last message time, then by creation time
    existingChats.sort((a, b) => {
      // Prioritize chats with unread messages
      if (a.unreadCount && !b.unreadCount) return -1
      if (!a.unreadCount && b.unreadCount) return 1

      // Then sort by last message time if both have messages
      if (a.lastMessageTime && b.lastMessageTime) {
        return new Date(b.lastMessageTime).getTime() - new Date(a.lastMessageTime).getTime()
      }

      // If one has messages and the other doesn't, prioritize the one with messages
      if (a.lastMessageTime && !b.lastMessageTime) return -1
      if (!a.lastMessageTime && b.lastMessageTime) return 1

      // If neither has messages, sort alphabetically
      return `${a.name} ${a.lastname}`.localeCompare(`${b.name} ${b.lastname}`)
    })

    // Sort new users: online users first, then by name
    newUsers.sort((a, b) => {
      // Prioritize online users
      const aOnline = isUserOnline(a.id)
      const bOnline = isUserOnline(b.id)
      if (aOnline && !bOnline) return -1
      if (!aOnline && bOnline) return 1

      // Sort by name
      return `${a.name} ${a.lastname}`.localeCompare(`${b.name} ${b.lastname}`)
    })

    return { existingChats, newUsers }
  }

  const getChatLastMessage = (chat: any) => {
    if (chat.messages && chat.messages.length > 0) {
      const lastMessage = chat.messages[0]
      return {
        content: lastMessage.content.length > 50 
          ? lastMessage.content.substring(0, 50) + '...' 
          : lastMessage.content,
        time: formatDistanceToNow(new Date(lastMessage.createdAt), { addSuffix: true }),
        sender: lastMessage.sender.name
      }
    }
    return null
  }

  const handleUserSelect = async (chatUser: ChatUser) => {
    console.log('handleUserSelect called with:', chatUser)
    console.log('Current chats:', chats)
    
    hapticFeedback.select()
    
    if (chatUser.isChat && chatUser.chatId) {
      // Existing chat - just select it
      console.log('Selecting existing chat:', chatUser.chatId)
      const chat = chats.find(c => c.id === chatUser.chatId)
      if (chat) {
        setActiveChat(chat)
        setShowMobileChat(true) // Show chat on mobile
        // Mark chat as read when opened (works for both private and group chats)
        markChatAsRead(chat.id)
      }
    } else {
      // No existing chat - create a private chat
      // Since we trust our chat list logic, if the user is in newUsers, they don't have a chat
      console.log('Creating new chat with user:', chatUser.id, chatUser.name, chatUser.lastname)
      const newChat = await createChat(
        `${chatUser.name} ${chatUser.lastname}`, 
        false, 
        [chatUser.id]
      )
      console.log('Created/found chat:', newChat)
      if (newChat) {
        hapticFeedback.success()
        setActiveChat(newChat)
        setShowMobileChat(true) // Show chat on mobile
        markChatAsRead(newChat.id)
      } else {
        hapticFeedback.error()
      }
    }
  }

  const handleBackToList = () => {
    hapticFeedback.navigate()
    setShowMobileChat(false)
    setActiveChat(null)
  }

  const getDisplayName = (chatUser: ChatUser) => {
    if (chatUser.isGroup) {
      return chatUser.name
    }
    return `${chatUser.name} ${chatUser.lastname}`
  }

  const getInitials = (chatUser: ChatUser) => {
    if (chatUser.isGroup) return null
    return `${chatUser.name[0]}${chatUser.lastname[0]}`
  }

  const getOnlineStatus = (chatUser: ChatUser) => {
    if (chatUser.isGroup) {
      // For group chats, count online members
      const onlineMembers = chatUser.members?.filter((m: any) => 
        m.userId !== currentUser?.id && isUserOnline(m.userId)
      ).length || 0
      return onlineMembers > 0 ? `${onlineMembers} online` : 'No one online'
    } else {
      // For users, show their status
      const userStatus = getUserStatus(chatUser.id)
      if (userStatus?.isOnline) {
        return userStatus.currentPage ? `Online • ${userStatus.currentPage}` : 'Online'
      } else if (userStatus?.lastSeen) {
        return `Last seen ${formatDistanceToNow(userStatus.lastSeen, { addSuffix: true })}`
      }
      return 'Offline'
    }
  }

  const { existingChats, newUsers } = getCombinedChatList()

  if (loading && users.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="flex h-full bg-white dark:bg-gray-900">
      {/* Chat List Sidebar - Hidden on mobile when chat is active */}
      <div className={`
        ${showMobileChat ? 'hidden md:flex' : 'flex'} 
        w-full md:w-1/3 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm 
        border-r border-gray-200/50 dark:border-gray-700/50 flex-col
      `}>
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50">
          <div className="flex items-center justify-between">
            <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-gray-100">Messages</h2>
            <button
              onClick={() => {
                hapticFeedback.button()
                setShowNewGroupChat(true)
              }}
              className="
                p-2 md:p-2.5 rounded-xl shadow-lg
                bg-gradient-to-r from-blue-500 to-blue-600 
                hover:from-blue-600 hover:to-blue-700
                text-white transform transition-all duration-200 
                hover:scale-105 hover:shadow-xl hover:shadow-blue-500/25
                active:scale-95
                backdrop-blur-sm
                before:absolute before:inset-0 before:rounded-xl 
                before:bg-gradient-to-r before:from-white/20 before:to-transparent 
                before:opacity-50 before:pointer-events-none
                relative overflow-hidden
              "
              title="Create Group Chat"
            >
              <UserGroupIcon className="h-4 w-4 md:h-5 md:w-5 relative z-10" />
            </button>
          </div>
        </div>

        {/* Chat List */}
        <div className="flex-1 overflow-y-auto">
          {existingChats.length === 0 && newUsers.length === 0 ? (
            <div className="p-4 text-center">
              <ChatBubbleLeftRightIcon className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400">No users available</p>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {/* Existing Chats with Messages */}
              {existingChats.map((chatUser) => {
                const hasUnread = (chatUser.unreadCount || 0) > 0
                const isUserOnlineStatus = !chatUser.isGroup && isUserOnline(chatUser.id)
                const onlineStatus = getOnlineStatus(chatUser)
                const isActiveChat = activeChat?.id === chatUser.chatId || 
                  (!chatUser.isChat && activeChat && !activeChat.isGroup && 
                   activeChat.members.some((m: any) => m.userId === chatUser.id))
                
                return (
                  <button
                    key={chatUser.isGroup ? `group-${chatUser.id}` : `user-${chatUser.id}`}
                    onClick={() => handleUserSelect(chatUser)}
                    className={`
                      w-full p-3 md:p-4 text-left rounded-2xl transition-all duration-200 mb-2
                      transform hover:scale-[1.02] hover:shadow-lg
                      ${isActiveChat
                        ? `
                          bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25
                          before:absolute before:inset-0 before:rounded-2xl 
                          before:bg-gradient-to-r before:from-white/20 before:to-transparent 
                          before:opacity-50 before:pointer-events-none
                          relative overflow-hidden
                        `
                        : `
                          bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-700
                          hover:from-gray-100 hover:to-gray-50 dark:hover:from-gray-700 dark:hover:to-gray-600
                          text-gray-900 dark:text-gray-100
                          shadow-sm hover:shadow-md
                        `
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3 relative z-10">
                      <div className="relative">
                        {chatUser.isGroup ? (
                          <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                            <UserGroupIcon className="h-5 w-5 md:h-6 md:w-6 text-white" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/10">
                            <span className="text-blue-600 dark:text-blue-300 font-bold text-sm md:text-lg">
                              {getInitials(chatUser)}
                            </span>
                          </div>
                        )}
                        
                        {/* Online indicator for private chats */}
                        {!chatUser.isGroup && isUserOnlineStatus && (
                          <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-4 md:h-4 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full shadow-lg animate-pulse"></div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className={`font-semibold truncate text-sm md:text-base ${hasUnread ? 'font-bold' : ''}`}>
                            {getDisplayName(chatUser)}
                          </h3>
                          <div className="flex items-center space-x-2">
                            {hasUnread && (
                              <div className="
                                min-w-[18px] h-4 md:min-w-[20px] md:h-5 px-1 md:px-2 flex items-center justify-center
                                bg-gradient-to-r from-red-500 to-red-600 text-white
                                rounded-full text-xs font-bold shadow-lg shadow-red-500/25
                                animate-pulse-glow
                              ">
                                {chatUser.unreadCount! > 99 ? '99+' : chatUser.unreadCount}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {/* Online status */}
                        <p className={`text-xs truncate mt-1 ${
                          isActiveChat 
                            ? 'text-blue-100' 
                            : isUserOnlineStatus 
                              ? 'text-green-600 dark:text-green-400 font-medium' 
                              : 'text-gray-500 dark:text-gray-400'
                        }`}>
                          {onlineStatus}
                        </p>
                        
                        {chatUser.lastMessage && (
                          <p className={`text-xs md:text-sm truncate mt-1 ${
                            isActiveChat 
                              ? 'text-blue-100' 
                              : 'text-gray-600 dark:text-gray-400'
                          }`}>
                            <span className="font-medium">{chatUser.lastMessage.sender}:</span> {chatUser.lastMessage.content}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}

              {/* Divider - only show if there are both existing chats and new users */}
              {existingChats.length > 0 && newUsers.length > 0 && (
                <div className="flex items-center my-4 px-2">
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-600 to-transparent"></div>
                  <span className="px-4 text-xs font-semibold text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-900 rounded-full">
                    Start new Chat
                  </span>
                  <div className="flex-1 h-px bg-gradient-to-r from-transparent via-gray-300 dark:via-gray-600 to-transparent"></div>
                </div>
              )}

              {/* New Users (no existing chats) */}
              {newUsers.map((chatUser) => {
                const isUserOnlineStatus = isUserOnline(chatUser.id)
                const onlineStatus = getOnlineStatus(chatUser)
                const isActiveChat = activeChat && !activeChat.isGroup && 
                  activeChat.members.some((m: any) => m.userId === chatUser.id)
                
                return (
                  <button
                    key={`new-user-${chatUser.id}`}
                    onClick={() => handleUserSelect(chatUser)}
                    className={`
                      w-full p-3 md:p-4 text-left rounded-2xl transition-all duration-200 mb-2
                      transform hover:scale-[1.02] hover:shadow-lg
                      ${isActiveChat
                        ? `
                          bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg shadow-blue-500/25
                          before:absolute before:inset-0 before:rounded-2xl 
                          before:bg-gradient-to-r before:from-white/20 before:to-transparent 
                          before:opacity-50 before:pointer-events-none
                          relative overflow-hidden
                        `
                        : `
                          bg-gradient-to-r from-gray-50 to-white dark:from-gray-800 dark:to-gray-700
                          hover:from-gray-100 hover:to-gray-50 dark:hover:from-gray-700 dark:hover:to-gray-600
                          text-gray-900 dark:text-gray-100
                          shadow-sm hover:shadow-md
                        `
                      }
                    `}
                  >
                    <div className="flex items-center space-x-3 relative z-10">
                      <div className="relative">
                        <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/10">
                          <span className="text-blue-600 dark:text-blue-300 font-bold text-sm md:text-lg">
                            {getInitials(chatUser)}
                          </span>
                        </div>
                        
                        {/* Online indicator */}
                        {isUserOnlineStatus && (
                          <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-4 md:h-4 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full shadow-lg animate-pulse"></div>
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold truncate text-sm md:text-base">
                            {getDisplayName(chatUser)}
                          </h3>
                          <div className="flex items-center space-x-2">
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              isActiveChat 
                                ? 'bg-blue-400 text-white' 
                                : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300'
                            }`}>
                              New
                            </span>
                          </div>
                        </div>
                        
                        {/* Room number */}
                        {chatUser.roomNumber && (
                          <p className={`text-xs truncate mt-1 ${
                            isActiveChat 
                              ? 'text-blue-100' 
                              : 'text-gray-500 dark:text-gray-400'
                          }`}>
                            Room {chatUser.roomNumber}
                          </p>
                        )}
                        
                        {/* Online status */}
                        <p className={`text-xs truncate mt-1 ${
                          isActiveChat 
                            ? 'text-blue-100' 
                            : isUserOnlineStatus 
                              ? 'text-green-600 dark:text-green-400 font-medium' 
                              : 'text-gray-500 dark:text-gray-400'
                        }`}>
                          {onlineStatus}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Chat Area - Full width on mobile when active */}
      <div className={`
        ${showMobileChat ? 'flex' : 'hidden md:flex'} 
        flex-1 flex-col
      `}>
        {activeChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 md:p-6 border-b border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50 backdrop-blur-sm">
              <div className="flex items-center space-x-4">
                {/* Back button for mobile */}
                <button
                  onClick={handleBackToList}
                  className="
                    md:hidden p-2 rounded-xl
                    bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600
                    text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200
                    shadow-lg hover:shadow-xl transition-all duration-200
                    transform hover:scale-105 active:scale-95
                  "
                >
                  <ArrowLeftIcon className="h-5 w-5" />
                </button>

                <div className="relative">
                  {activeChat.isGroup ? (
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/25">
                      <UserGroupIcon className="h-5 w-5 md:h-6 md:w-6 text-white" />
                    </div>
                  ) : (
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/10">
                      <span className="text-blue-600 dark:text-blue-300 font-bold text-sm md:text-lg">
                        {(() => {
                          const otherMember = activeChat.members.find((m: any) => m.userId !== currentUser?.id)
                          return otherMember ? `${otherMember.user.name[0]}${otherMember.user.lastname[0]}` : '?'
                        })()}
                      </span>
                    </div>
                  )}
                  
                  {/* Online indicator */}
                  {!activeChat.isGroup && (() => {
                    const otherMember = activeChat.members.find((m: any) => m.userId !== currentUser?.id)
                    return otherMember && isUserOnline(otherMember.user.id) ? (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 md:w-4 md:h-4 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full shadow-lg animate-pulse"></div>
                    ) : null
                  })()}
                </div>
                
                <div className="flex-1">
                  <h2 className="text-lg md:text-xl font-bold text-gray-900 dark:text-gray-100">
                    {activeChat.isGroup ? activeChat.name : (() => {
                      const otherMember = activeChat.members.find((m: any) => m.userId !== currentUser?.id)
                      return otherMember ? `${otherMember.user.name} ${otherMember.user.lastname}` : 'Unknown User'
                    })()}
                  </h2>
                  <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 font-medium">
                    {activeChat.isGroup ? (() => {
                      const onlineMembers = activeChat.members.filter((m: any) => 
                        m.userId !== currentUser?.id && isUserOnline(m.userId)
                      ).length
                      return onlineMembers > 0 ? `${onlineMembers} online` : 'No one online'
                    })() : (() => {
                      const otherMember = activeChat.members.find((m: any) => m.userId !== currentUser?.id)
                      if (otherMember) {
                        const userStatus = getUserStatus(otherMember.user.id)
                        if (userStatus?.isOnline) {
                          return userStatus.currentPage ? `Online • ${userStatus.currentPage}` : 'Online'
                        } else if (userStatus?.lastSeen) {
                          return `Last seen ${formatDistanceToNow(userStatus.lastSeen, { addSuffix: true })}`
                        }
                      }
                      return 'Offline'
                    })()}
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-gradient-to-br from-gray-50/30 to-white/30 dark:from-gray-900/30 dark:to-gray-800/30">
              {(() => {
                // Filter messages to only show those for the active chat
                const activeChatMessages = messages.filter(message => message.chatId === activeChat.id)
                
                return activeChatMessages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <ChatBubbleLeftRightIcon className="h-12 w-12 md:h-16 md:w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500 dark:text-gray-400 text-base md:text-lg font-medium">No messages yet</p>
                      <p className="text-gray-400 dark:text-gray-500 text-sm">Start the conversation!</p>
                    </div>
                  </div>
                ) : (
                  activeChatMessages.map((message) => (
                    <MessageBubble
                      key={message.id}
                      message={message}
                      isOwn={message.senderId === currentUser?.id}
                    />
                  ))
                )
              })()}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 md:p-6 border-t border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-white to-gray-50/50 dark:from-gray-900 dark:to-gray-800/50 backdrop-blur-sm">
              <form onSubmit={handleSendMessage} className="flex space-x-3 md:space-x-4">
                <input
                  type="text"
                  value={newMessage}
                  onChange={handleInputChange}
                  onFocus={() => hapticFeedback.input.focus()}
                  onBlur={() => hapticFeedback.input.blur()}
                  placeholder="Type a message..."
                  className="
                    flex-1 px-4 py-3 md:px-6 md:py-4 rounded-2xl border-0
                    bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700
                    text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400
                    shadow-inner shadow-gray-200/50 dark:shadow-gray-900/50
                    focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:shadow-lg
                    transition-all duration-200 backdrop-blur-sm font-medium
                    text-sm md:text-base
                  "
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim()}
                  onClick={() => hapticFeedback.button()}
                  className="
                    px-4 py-3 md:px-6 md:py-4 rounded-2xl font-semibold
                    bg-gradient-to-r from-blue-500 to-blue-600 
                    hover:from-blue-600 hover:to-blue-700
                    disabled:from-gray-300 disabled:to-gray-400
                    text-white shadow-lg hover:shadow-xl
                    transform transition-all duration-200 
                    hover:scale-105 active:scale-95
                    disabled:cursor-not-allowed disabled:transform-none
                    backdrop-blur-sm
                    before:absolute before:inset-0 before:rounded-2xl 
                    before:bg-gradient-to-r before:from-white/20 before:to-transparent 
                    before:opacity-50 before:pointer-events-none
                    relative overflow-hidden
                  "
                >
                  <PaperAirplaneIcon className="h-4 w-4 md:h-5 md:w-5 relative z-10" />
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-gray-50/30 to-white/30 dark:from-gray-900/30 dark:to-gray-800/30">
            <div className="text-center">
              <ChatBubbleLeftRightIcon className="h-16 w-16 md:h-24 md:w-24 text-gray-300 dark:text-gray-600 mx-auto mb-6" />
              <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Select a conversation</h3>
              <p className="text-gray-500 dark:text-gray-400 text-base md:text-lg font-medium">Choose someone to start messaging</p>
            </div>
          </div>
        )}
      </div>

      {/* New Group Chat Modal */}
      {showNewGroupChat && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in p-4">
          <div className="modal-content rounded-2xl p-6 md:p-8 w-full max-w-md mx-4 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-gray-100">New Group Chat</h3>
              <button
                onClick={() => {
                  hapticFeedback.modal.close()
                  setShowNewGroupChat(false)
                }}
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
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Group Name <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={groupChatName}
                  onChange={(e) => setGroupChatName(e.target.value)}
                  onFocus={() => hapticFeedback.input.focus()}
                  onBlur={() => hapticFeedback.input.blur()}
                  placeholder="Enter group name or leave empty for auto-generated..."
                  className="input"
                />
                {!groupChatName.trim() && selectedUsers.length > 0 && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Auto-generated name: {(() => {
                      const selectedUserNames = selectedUsers
                        .slice(0, 3)
                        .map(userId => {
                          const user = users.find(u => u.id === userId)
                          return user ? `${user.name} ${user.lastname}` : 'Unknown'
                        })
                      
                      if (selectedUsers.length > 3) {
                        return `${selectedUserNames.join(', ')} and ${selectedUsers.length - 3} more`
                      } else {
                        return selectedUserNames.join(', ')
                      }
                    })()}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Select Members
                </label>
                <div className="max-h-48 overflow-y-auto space-y-2 border border-gray-200 dark:border-gray-700 rounded-2xl p-3">
                  {users
                    .filter(user => user.id !== currentUser?.id)
                    .map((user) => {
                      const isOnline = isUserOnline(user.id)
                      const userStatus = getUserStatus(user.id)
                      
                      return (
                        <label
                          key={user.id}
                          className="flex items-center space-x-3 p-2 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={selectedUsers.includes(user.id)}
                            onChange={() => toggleUserSelection(user.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <div className="relative">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-100 to-blue-200 dark:from-blue-900 dark:to-blue-800 rounded-xl flex items-center justify-center">
                              <span className="text-blue-600 dark:text-blue-300 font-bold text-sm">
                                {user.name[0]}{user.lastname[0]}
                              </span>
                            </div>
                            {isOnline && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border border-white dark:border-gray-800 rounded-full"></div>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                              {user.name} {user.lastname}
                            </p>
                            <p className={`text-xs ${
                              isOnline 
                                ? 'text-green-600 dark:text-green-400' 
                                : 'text-gray-500 dark:text-gray-400'
                            }`}>
                              Room {user.roomNumber} • {isOnline 
                                ? (userStatus?.currentPage ? `Online • ${userStatus.currentPage}` : 'Online')
                                : userStatus?.lastSeen 
                                  ? `Last seen ${formatDistanceToNow(userStatus.lastSeen, { addSuffix: true })}`
                                  : 'Offline'
                              }
                            </p>
                          </div>
                        </label>
                      )
                    })}
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => {
                    hapticFeedback.modal.close()
                    setShowNewGroupChat(false)
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    hapticFeedback.button()
                    handleCreateGroupChat()
                  }}
                  disabled={selectedUsers.length === 0}
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Create Group
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function Page() {
  return <ChatPage />
} 