'use client'

import { formatDistanceToNow } from 'date-fns'
import { CheckIcon, ClockIcon, EyeIcon } from '@heroicons/react/24/outline'

interface User {
  id: string
  name: string
  lastname: string
  avatar?: string
}

interface Message {
  id: string
  content: string
  senderId: string
  chatId: string
  createdAt: string
  sender: User
  isRead?: boolean
}

interface MessageBubbleProps {
  message: Message
  isOwn: boolean
  showSender?: boolean
  currentUser?: User | null
}

const MessageStatusIcon = ({ isRead, isOwn }: { isRead?: boolean, isOwn: boolean }) => {
  if (!isOwn) return null
  
  if (isRead) {
    return (
      <EyeIcon className="w-3 h-3 text-blue-400 opacity-80" />
    )
  }
  
  return (
    <CheckIcon className="w-3 h-3 text-gray-400 opacity-60" />
  )
}

export default function MessageBubble({ message, isOwn, showSender, currentUser }: MessageBubbleProps) {
  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-xs lg:max-w-md ${isOwn ? 'order-2' : 'order-1'}`}>
        {/* Sender name for group chats */}
        {showSender && !isOwn && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-1">
            {message.sender.name}
          </div>
        )}
        
        {/* Message bubble */}
        <div
          className={`
            relative px-4 py-3 rounded-2xl shadow-lg backdrop-blur-sm
            ${isOwn 
              ? `
                bg-gradient-to-br from-blue-500 to-blue-600 text-white
                shadow-blue-500/25 dark:shadow-blue-500/20
                before:absolute before:inset-0 before:rounded-2xl 
                before:bg-gradient-to-br before:from-white/20 before:to-transparent 
                before:opacity-50 before:pointer-events-none
                after:absolute after:inset-px after:rounded-2xl 
                after:bg-gradient-to-br after:from-white/10 after:to-transparent 
                after:pointer-events-none
              `
              : `
                bg-gradient-to-br from-gray-100 to-gray-200 text-gray-900
                dark:from-gray-700 dark:to-gray-800 dark:text-gray-100
                shadow-gray-500/10 dark:shadow-gray-900/20
                before:absolute before:inset-0 before:rounded-2xl 
                before:bg-gradient-to-br before:from-white/30 before:to-transparent 
                before:opacity-60 before:pointer-events-none
                dark:before:from-white/5
                after:absolute after:inset-px after:rounded-2xl 
                after:bg-gradient-to-br after:from-white/20 after:to-transparent 
                after:pointer-events-none
                dark:after:from-white/5
              `
            }
            transform transition-all duration-200 hover:scale-[1.02] hover:shadow-xl
            ${isOwn ? 'hover:shadow-blue-500/30' : 'hover:shadow-gray-500/20'}
          `}
        >
          {/* Glass reflection effect */}
          <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
            <div className={`
              absolute top-0 left-0 right-0 h-1/2 
              bg-gradient-to-b from-white/20 to-transparent
              ${isOwn ? 'opacity-40' : 'opacity-30 dark:opacity-10'}
            `} />
          </div>
          
          {/* Message content */}
          <div className="relative z-10">
            <p className="text-sm leading-relaxed break-words">
              {message.content}
            </p>
            
            {/* Timestamp and status */}
            <div className="flex items-center justify-between mt-2 gap-2">
              <span className={`
                text-xs font-medium
                ${isOwn 
                  ? 'text-blue-100/80' 
                  : 'text-gray-500 dark:text-gray-400'
                }
              `}>
                {formatDistanceToNow(new Date(message.createdAt), { addSuffix: true })}
              </span>
              
              {/* Status indicator */}
              <div className="flex items-center">
                <MessageStatusIcon isRead={message.isRead} isOwn={isOwn} />
              </div>
            </div>
          </div>
          
          {/* Message tail */}
          <div className={`
            absolute top-4 w-3 h-3 transform rotate-45
            ${isOwn 
              ? `
                -right-1 bg-gradient-to-br from-blue-500 to-blue-600
                shadow-lg shadow-blue-500/25
              `
              : `
                -left-1 bg-gradient-to-br from-gray-100 to-gray-200
                dark:from-gray-700 dark:to-gray-800
                shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
              `
            }
          `} />
        </div>
      </div>
    </div>
  )
} 