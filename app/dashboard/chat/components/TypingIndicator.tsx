'use client'

export default function TypingIndicator({ userName }: { userName?: string }) {
  return (
    <div className="flex justify-start mb-4">
      <div className="max-w-xs lg:max-w-md">
        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1 px-1">
          {userName || 'Someone'} is typing...
        </div>
        
        <div className="
          relative px-4 py-3 rounded-2xl shadow-lg backdrop-blur-sm
          bg-gradient-to-br from-gray-100 to-gray-200 text-gray-900
          dark:from-gray-700 dark:to-gray-800 dark:text-gray-100
          shadow-gray-500/10 dark:shadow-gray-900/20
          before:absolute before:inset-0 before:rounded-2xl 
          before:bg-gradient-to-br before:from-white/30 before:to-transparent 
          before:opacity-60 before:pointer-events-none
          dark:before:from-white/5
        ">
          {/* Glass reflection effect */}
          <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
            <div className="
              absolute top-0 left-0 right-0 h-1/2 
              bg-gradient-to-b from-white/20 to-transparent
              opacity-30 dark:opacity-10
            " />
          </div>
          
          {/* Typing animation */}
          <div className="relative z-10 flex items-center space-x-1">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
          
          {/* Message tail */}
          <div className="
            absolute top-4 w-3 h-3 transform rotate-45 -left-1
            bg-gradient-to-br from-gray-100 to-gray-200
            dark:from-gray-700 dark:to-gray-800
            shadow-lg shadow-gray-500/10 dark:shadow-gray-900/20
          " />
        </div>
      </div>
    </div>
  )
} 